<?php
// Secure User 6-digit transaction PIN hashing and verification helper.
// Ensures user accounts are guarded during high-sensitivity withdrawal requests.

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/session.php';
require_once __DIR__ . '/helpers.php';

/**
 * Check if the user has defined a transactions PIN code
 * @param int $userId
 * @return bool
 */
function hasUserPIN($userId) {
    $pdo = getDBConnection();
    $stmt = $pdo->prepare("SELECT user_id FROM user_pins WHERE user_id = ?");
    $stmt->execute([$userId]);
    return (bool)$stmt->fetch();
}

/**
 * Initialize / Create a new 6-digit transaction PIN
 * 
 * @param int $userId Target User ID
 * @param string $newPin 6-digit PIN
 * @param string $confirmPin Matching 6-digit PIN
 * @param string $password Account password for authorization
 * @return array ['success' => bool, 'message' => string]
 */
function createUserPIN($userId, $newPin, $confirmPin, $password) {
    if (strlen($newPin) !== 6 || !is_numeric($newPin)) {
        return ['success' => false, 'message' => 'Format PIN transaksi salah. PIN wajib berupa 6 digit angka saja.'];
    }
    if ($newPin !== $confirmPin) {
        return ['success' => false, 'message' => 'Konfirmasi PIN transaksi tidak cocok.'];
    }
    
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        // 1. Verify user's account password
        $stmtUser = $pdo->prepare("SELECT password FROM users WHERE id = ? FOR UPDATE");
        $stmtUser->execute([$userId]);
        $hashPassword = $stmtUser->fetchColumn();
        
        if (!$hashPassword || !password_verify($password, $hashPassword)) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Sandi akun salah. Pembuatan PIN dibatalkan.'];
        }
        
        // Check if user already had a PIN
        $stmtCheck = $pdo->prepare("SELECT user_id FROM user_pins WHERE user_id = ? FOR UPDATE");
        $stmtCheck->execute([$userId]);
        if ($stmtCheck->fetch()) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Kamu sudah memiliki PIN transaksi. Gunakan menu ganti PIN jika ingin mengubahnya.'];
        }
        
        // Hash PIN securely
        $hashedPin = password_hash($newPin, PASSWORD_BCRYPT);
        
        // Insert PIN
        $stmtInsert = $pdo->prepare("INSERT INTO user_pins (user_id, pin_hash) VALUES (?, ?)");
        $stmtInsert->execute([$userId, $hashedPin]);
        
        $pdo->commit();
        writeLog('security.log', "User ID: {$userId} successfully created a transaction PIN.");
        return ['success' => true, 'message' => 'PIN transaksi berhasil dibuat dan diamankan!'];
        
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('security_error.log', "Create PIN fails: " . $e->getMessage());
        return ['success' => false, 'message' => 'Terjadi masalah teknis server sewaktu menyimpan PIN baru.'];
    }
}

/**
 * Securely change an existing transaction PIN
 * 
 * @param int $userId Target User ID
 * @param string $oldPin Active 6-digit PIN
 * @param string $newPin New 6-digit PIN
 * @param string $confirmPin Matching new 6-digit PIN
 * @param string $password Account password for verification
 * @return array ['success' => bool, 'message' => string]
 */
function changeUserPIN($userId, $oldPin, $newPin, $confirmPin, $password) {
    if (strlen($newPin) !== 6 || !is_numeric($newPin) || strlen($oldPin) !== 6 || !is_numeric($oldPin)) {
        return ['success' => false, 'message' => 'Format PIN salah. PIN harus berupa 6 digit angka.'];
    }
    if ($newPin !== $confirmPin) {
        return ['success' => false, 'message' => 'Konfirmasi PIN transaksi baru tidak cocok.'];
    }
    
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        // 1. Verify user's account password
        $stmtUser = $pdo->prepare("SELECT password FROM users WHERE id = ? FOR UPDATE");
        $stmtUser->execute([$userId]);
        $hashPassword = $stmtUser->fetchColumn();
        
        if (!$hashPassword || !password_verify($password, $hashPassword)) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Sandi akun salah. Ganti PIN dibatalkan.'];
        }
        
        // 2. Load and verify old PIN hash
        $stmtPIN = $pdo->prepare("SELECT pin_hash FROM user_pins WHERE user_id = ? FOR UPDATE");
        $stmtPIN->execute([$userId]);
        $oldHash = $stmtPIN->fetchColumn();
        
        if (!$oldHash || !password_verify($oldPin, $oldHash)) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'PIN transaksi lama Anda salah.'];
        }
        
        // Hash and update
        $newHash = password_hash($newPin, PASSWORD_BCRYPT);
        $stmtUpdate = $pdo->prepare("UPDATE user_pins SET pin_hash = ?, updated_at = NOW() WHERE user_id = ?");
        $stmtUpdate->execute([$newHash, $userId]);
        
        $pdo->commit();
        writeLog('security.log', "User ID: {$userId} successfully updated their transaction PIN.");
        return ['success' => true, 'message' => 'PIN transaksi Anda berhasil diubah!'];
        
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('security_error.log', "Change PIN fails: " . $e->getMessage());
        return ['success' => false, 'message' => 'Gagal memperbarui database PIN transaksi.'];
    }
}
