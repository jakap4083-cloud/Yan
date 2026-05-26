<?php
// User and Administrator authentication, registration, validation, and sessions

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/session.php';
require_once __DIR__ . '/ledger-helper.php';
require_once __DIR__ . '/helpers.php';

/**
 * Register a new user in the system
 * 
 * @param string $username Unique username
 * @param string $email Unique email
 * @param string $phone Unique phone number
 * @param string $password Raw password string
 * @param string|null $referralCode Optional referrer's referral code
 * @param string $fullName User's full name
 * @return array ['success' => bool, 'message' => string]
 */
function registerUser($username, $email, $phone, $password, $referralCode = null, $fullName = '') {
    $pdo = getDBConnection();
    
    // Validate inputs
    $username = preg_replace('/[^a-zA-Z0-9_]/', '', $username); // alphanumeric + underscore
    if (strlen($username) < 4) {
        return ['success' => false, 'message' => 'Username minimal 4 karakter alfanumerik.'];
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return ['success' => false, 'message' => 'Alamat email tidak valid.'];
    }
    if (strlen($phone) < 9 || !is_numeric($phone)) {
        return ['success' => false, 'message' => 'Nomor HP tidak valid. Hanya angka diperbolehkan.'];
    }
    if (strlen($password) < 8) {
        return ['success' => false, 'message' => 'Password minimal 8 karakter.'];
    }
    
    try {
        // Check uniqueness in database
        $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ? OR email = ? OR phone = ?");
        $stmt->execute([$username, $email, $phone]);
        if ($stmt->fetch()) {
            return ['success' => false, 'message' => 'Username, Email, atau Nomor HP sudah terdaftar.'];
        }

        // Validate referrer code if provided
        $referrerId = null;
        $referrerCode = null;
        if (!empty($referralCode)) {
            $stmtRef = $pdo->prepare("SELECT id, referral_code FROM users WHERE referral_code = ? AND status != 'blocked'");
            $stmtRef->execute([$referralCode]);
            $ref = $stmtRef->fetch();
            if ($ref) {
                $referrerId = $ref['id'];
                $referrerCode = $ref['referral_code'];
            } else {
                return ['success' => false, 'message' => 'Kode referral tidak valid atau akun dinonaktifkan.'];
            }
        }

        $pdo->beginTransaction();

        // Generate unique referral code for this new user
        $myReferralCode = '';
        do {
            $myReferralCode = 'NX' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 6));
            $stmtCheck = $pdo->prepare("SELECT id FROM users WHERE referral_code = ?");
            $stmtCheck->execute([$myReferralCode]);
        } while ($stmtCheck->fetch());

        // Password Hash
        $hashedPassword = password_hash($password, PASSWORD_BCRYPT);

        // Insert new User
        $stmtInsert = $pdo->prepare("
            INSERT INTO users (username, email, phone, password, referral_code, referred_by) 
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmtInsert->execute([$username, $email, $phone, $hashedPassword, $myReferralCode, $referrerCode]);
        $newUserId = $pdo->lastInsertId();

        // Create Profile
        $stmtProfile = $pdo->prepare("INSERT INTO user_profiles (user_id, full_name) VALUES (?, ?)");
        $stmtProfile->execute([$newUserId, empty($fullName) ? $username : $fullName]);

        // Create initial wallets
        // bonus_balance gets Rp15.000 starting credit
        $startingBonus = 15000.00;
        $stmtBalance = $pdo->prepare("
            INSERT INTO balance_accounts (user_id, main_balance, bonus_balance, profit_balance, commission_balance, locked_balance, total_profit) 
            VALUES (?, 0.00, ?, 0.00, 0.00, 0.00, 0.00)
        ");
        $stmtBalance->execute([$newUserId, $startingBonus]);

        // Create VIP 0 standard relation
        $stmtVip = $pdo->prepare("INSERT INTO user_vip_status (user_id, current_vip) VALUES (?, 0)");
        $stmtVip->execute([$newUserId]);

        // Update Promo Counters (registered users metrics count in stats)
        $pdo->prepare("UPDATE promo_counters SET registered_users = registered_users + 1")->execute();

        // Capture Referral Relationship Tree (Multi-level mapping L1, L2, L3)
        if ($referrerId !== null) {
            // Level 1 mapping
            $stmtL1 = $pdo->prepare("INSERT INTO user_referrals (parent_user_id, child_user_id, level) VALUES (?, ?, 1)");
            $stmtL1->execute([$referrerId, $newUserId]);

            // Map up to L2 and L3 by checking lineage of the parent
            $stmtLineage = $pdo->prepare("SELECT level_1_parent, level_2_parent FROM referral_tree WHERE user_id = ?");
            $stmtLineage->execute([$referrerId]);
            $lineage = $stmtLineage->fetch();

            $l2ParentId = $lineage ? $lineage['level_1_parent'] : null;
            $l3ParentId = $lineage ? $lineage['level_2_parent'] : null;

            if ($l2ParentId) {
                $stmtL2 = $pdo->prepare("INSERT INTO user_referrals (parent_user_id, child_user_id, level) VALUES (?, ?, 2)");
                $stmtL2->execute([$l2ParentId, $newUserId]);
            }
            if ($l3ParentId) {
                $stmtL3 = $pdo->prepare("INSERT INTO user_referrals (parent_user_id, child_user_id, level) VALUES (?, ?, 3)");
                $stmtL3->execute([$l3ParentId, $newUserId]);
            }

            // Insert into the tree table
            $stmtTree = $pdo->prepare("
                INSERT INTO referral_tree (user_id, level_1_parent, level_2_parent, level_3_parent) 
                VALUES (?, ?, ?, ?)
            ");
            $stmtTree->execute([$newUserId, $referrerId, $l2ParentId, $l3ParentId]);
        } else {
            // Tree placeholder with empty parents
            $stmtTree = $pdo->prepare("
                INSERT INTO referral_tree (user_id, level_1_parent, level_2_parent, level_3_parent) 
                VALUES (?, NULL, NULL, NULL)
            ");
            $stmtTree->execute([$newUserId]);
        }

        // Initialize ledger for register bonus
        recordLedgerTransaction(
            $newUserId, 
            'daily_bonus', 
            $startingBonus, 
            'bonus', 
            'in', 
            null, 
            "welcome_bonus_{$newUserId}", 
            "Bonus Pendaftaran Selamat Datang Rp15.000"
        );

        $pdo->commit();
        writeLog('registry.log', "User '{$username}' successfully created. ID: {$newUserId}. Ref: {$myReferralCode}");
        return ['success' => true, 'message' => 'Registrasi berhasil, silakan login.'];

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('registry_error.log', "Reg Failed. User: {$username}. err: " . $e->getMessage());
        return ['success' => false, 'message' => 'Terjadi masalah teknis server sewaktu registrasi.'];
    }
}

/**
 * Perform login session sequence for Users
 * 
 * @param string $login Key (email, username, or phone number)
 * @param string $password Raw input password
 * @param string $ipAddress Client IP
 * @return array ['success' => bool, 'message' => string]
 */
function attemptUserLogin($login, $password, $ipAddress = '') {
    $pdo = getDBConnection();

    try {
        $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ? OR email = ? OR phone = ?");
        $stmt->execute([$login, $login, $login]);
        $user = $stmt->fetch();

        if (!$user) {
            return ['success' => false, 'message' => 'Kombinasi Username / Sandi salah.'];
        }

        // Check if user account is blocked
        if ($user['status'] === 'blocked') {
            return ['success' => false, 'message' => 'Maaf, akun Anda telah dinonaktifkan oleh administrator.'];
        }

        // Verify Hash Password
        if (!password_verify($password, $user['password'])) {
            return ['success' => false, 'message' => 'Kombinasi Username / Sandi salah.'];
        }

        // Regenerate Session to prevent Session Fixation
        session_regenerate_id(true);

        $_SESSION['user_id'] = $user['id'];
        $_SESSION['username'] = $user['username'];
        $_SESSION['email'] = $user['email'];

        // Update profile last login meta logs
        $stmtUpdate = $pdo->prepare("UPDATE user_profiles SET last_login = NOW(), last_login_ip = ? WHERE user_id = ?");
        $stmtUpdate->execute([$ipAddress, $user['id']]);

        // Increment active user metric
        $pdo->prepare("UPDATE promo_counters SET active_users_today = active_users_today + 1")->execute();

        writeLog('sessions.log', "User '{$user['username']}' logged in. IP: {$ipAddress}");
        return ['success' => true, 'message' => 'Login berhasil. Selamat datang!'];

    } catch (Exception $e) {
        writeLog('sessions_error.log', "Login failed. Input: {$login}. err: " . $e->getMessage());
        return ['success' => false, 'message' => 'Terjadi kesalahan sistem, silakan coba lagi.'];
    }
}

/**
 * Perform administrator login session sequence
 */
function attemptAdminLogin($username, $password) {
    $pdo = getDBConnection();

    try {
        $stmt = $pdo->prepare("SELECT * FROM admins WHERE username = ?");
        $stmt->execute([$username]);
        $admin = $stmt->fetch();

        if (!$admin || !password_verify($password, $admin['password'])) {
            return ['success' => false, 'message' => 'Kombinasi Admin atau sandi salah.'];
        }

        session_regenerate_id(true);
        $_SESSION['admin_id'] = $admin['id'];
        $_SESSION['admin_username'] = $admin['username'];
        $_SESSION['admin_role'] = $admin['role'];

        writeLog('admin_sessions.log', "Admin '{$admin['username']}' logged in successfully.");
        return ['success' => true, 'message' => 'Berhasil masuk ke Dashboard Admin.'];
    } catch (Exception $e) {
        return ['success' => false, 'message' => 'Sistem login admin mengalami kegagalan.'];
    }
}

/**
 * Complete deletion of session variables and session cookie destruction
 */
function destroyCurrentSession() {
    $_SESSION = [];
    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000,
            $params["path"], $params["domain"],
            $params["secure"], $params["httponly"]
        );
    }
    session_destroy();
}
