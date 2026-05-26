<?php
// User linked bank accounts management helper.
// Enforces security parameters by requiring account password re-verification on edits.

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/session.php';
require_once __DIR__ . '/helpers.php';

/**
 * Configure or update user linked bank credentials
 * 
 * @param int $userId Target User ID
 * @param string $bankName Target financial institution (BCA, BNI, etc)
 * @param string $accNumber Account routing number
 * @param string $accName Owner full name
 * @param string $password Account raw password for verification checks
 * @return array ['success' => bool, 'message' => string]
 */
function updateUserBankAccount($userId, $bankName, $accNumber, $accName, $password) {
    if (empty($bankName) || empty($accNumber) || empty($accName)) {
        return ['success' => false, 'message' => 'Lengkapi seluruh data rekening bank Anda.'];
    }
    
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        // 1. Load user profile and password hashes
        $stmtUser = $pdo->prepare("SELECT password FROM users WHERE id = ? FOR UPDATE");
        $stmtUser->execute([$userId]);
        $hashPassword = $stmtUser->fetchColumn();
        
        // 2. Enforce strict verification parameters using password_verify
        if (!$hashPassword || !password_verify($password, $hashPassword)) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Kata sandi akun salah. Gagal memperbarui data rekening bank.'];
        }
        
        // 3. Upsert bank attributes mapping
        $stmtCheck = $pdo->prepare("SELECT user_id FROM user_bank_accounts WHERE user_id = ?");
        $stmtCheck->execute([$userId]);
        $exists = $stmtCheck->fetch();
        
        if ($exists) {
            $stmtUpdate = $pdo->prepare("UPDATE user_bank_accounts SET bank_name = ?, account_number = ?, account_name = ?, updated_at = NOW() WHERE user_id = ?");
            $stmtUpdate->execute([$bankName, $accNumber, $accName, $userId]);
        } else {
            $stmtInsert = $pdo->prepare("INSERT INTO user_bank_accounts (user_id, bank_name, account_number, account_name) VALUES (?, ?, ?, ?)");
            $stmtInsert->execute([$userId, $bankName, $accNumber, $accName]);
        }
        
        $pdo->commit();
        writeLog('security.log', "User ID: {$userId} configured bank account link: {$bankName} - {$accNumber}");
        return ['success' => true, 'message' => 'Rekening bank Anda berhasil disimpan dan dikaitkan!'];
        
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('security_error.log', "Linked bank configuration error: " . $e->getMessage());
        return ['success' => false, 'message' => 'Gagal mengubah rekening perbankan karena kendala sistem.'];
    }
}

/**
 * Fetch linked bank parameters
 * @param int $userId
 * @return array|null
 */
function getUserBankAccount($userId) {
    $pdo = getDBConnection();
    $stmt = $pdo->prepare("SELECT * FROM user_bank_accounts WHERE user_id = ?");
    $stmt->execute([$userId]);
    return $stmt->fetch() ?: null;
}
