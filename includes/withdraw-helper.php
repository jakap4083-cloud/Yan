<?php
// Secure withdrawal request form submission, fee calculator and validation helper
// Locks main wallet balances to prevent double spending during pending admin reviews

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/session.php';
require_once __DIR__ . '/ledger-helper.php';
require_once __DIR__ . '/vip-helper.php';
require_once __DIR__ . '/bank-helper.php';
require_once __DIR__ . '/pin-helper.php';
require_once __DIR__ . '/helpers.php';

/**
 * Handle user submit withdrawal request form
 * 
 * @param int $userId Target User ID
 * @param float $withdrawAmount Desired withdraw nominal
 * @param string $pinCode User's 6-digit transaction PIN
 * @return array ['success' => bool, 'message' => string]
 */
function requestWithdrawal($userId, $withdrawAmount, $pinCode) {
    if (empty($pinCode) || strlen($pinCode) !== 6 || !is_numeric($pinCode)) {
        return ['success' => false, 'message' => 'Format PIN transaksi salah. PIN wajib berupa 6 digit angka.'];
    }
    
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        // 1. Verify credentials: Secure PIN code verification
        $stmtPin = $pdo->prepare("SELECT pin_hash FROM user_pins WHERE user_id = ? FOR UPDATE");
        $stmtPin->execute([$userId]);
        $pinHash = $stmtPin->fetchColumn();
        
        if (!$pinHash || !password_verify($pinCode, $pinHash)) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'PIN transaksi tidak valid.'];
        }
        
        // 2. Verify associated bank account configured
        $stmtBank = $pdo->prepare("SELECT * FROM user_bank_accounts WHERE user_id = ?");
        $stmtBank->execute([$userId]);
        $bank = $stmtBank->fetch();
        
        if (!$bank) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Harap konfigurasikan nomor rekening bank Anda terlebih dahulu sebelum menarik dana.'];
        }
        
        // 3. Verify VIP constraint requirements limit rates & admin fee reduction
        $vip = getUserVIPDetails($userId);
        $withdrawAmount = (float)$withdrawAmount;
        
        if ($withdrawAmount < (float)$vip['min_withdraw']) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Minimal penarikan dana untuk tingkatan VIP kamu adalah ' . formatRupiah($vip['min_withdraw'])];
        }
        
        // 4. Verify main wallet credits are sufficient
        $stmtWallet = $pdo->prepare("SELECT main_balance FROM balance_accounts WHERE user_id = ? FOR UPDATE");
        $stmtWallet->execute([$userId]);
        $mainBalance = (float)$stmtWallet->fetchColumn();
        
        if ($mainBalance < $withdrawAmount) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Saldo Utama Anda saat ini tidak mencukupi untuk penarikan sebesar ' . formatRupiah($withdrawAmount)];
        }
        
        // Compute admin fees and nett payout
        $feeRate = (float)$vip['admin_fee_percent'];
        $adminFee = $withdrawAmount * ($feeRate / 100.00);
        $netAmount = max(0.00, $withdrawAmount - $adminFee);
        
        $trxId = 'W' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 8)) . time();
        $idempKey = "withdraw_request_{$trxId}";
        
        // 5. Deduct from main_balance, put inside locked_balance
        // All wallet adjustments pass strictly through Double-Entry Ledgers
        $okMain = recordLedgerTransaction(
            $userId,
            'withdraw_request',
            $withdrawAmount,
            'main',
            'out',
            $trxId,
            "{$idempKey}_main",
            "Pengajuan Penarikan Dana Ke Rekening {$bank['bank_name']}"
        );
        
        if (!$okMain) {
            throw new Exception("Withdrawal main balance lock failed.");
        }
        
        $okLock = recordLedgerTransaction(
            $userId,
            'withdraw_request',
            $withdrawAmount,
            'locked',
            'in',
            $trxId,
            "{$idempKey}_locked",
            "Dana Penarikan Terkunci untuk Tinjauan Admin"
        );
        
        if (!$okLock) {
            throw new Exception("Withdrawal secondary lock ledger addition failed.");
        }
        
        // 6. Create pending withdrawals list record
        $stmtInvoice = $pdo->prepare("
            INSERT INTO withdrawals (user_id, trx_id, amount, admin_fee, net_amount, bank_name, account_number, account_name, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
        ");
        $stmtInvoice->execute([
            $userId, $trxId, $withdrawAmount, $adminFee, $netAmount, $bank['bank_name'], $bank['account_number'], $bank['account_name']
        ]);
        
        $pdo->commit();
        writeLog('withdrawals.log', "User ID: {$userId} requested widthdrawal of " . formatRupiah($withdrawAmount) . " (Net: " . formatRupiah($netAmount) . "). Trx ID: {$trxId}");
        return ['success' => true, 'message' => 'Permintaan penarikan dana berhasil dikirim! Silakan tunggu persetujuan tim peninjau.'];
        
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('withdraw_error.log', "Withdrawal submission process failed ID: {$userId} error: " . $e->getMessage());
        return ['success' => false, 'message' => 'Terjadi kendala interkoneksi perbankan, coba kembali.'];
    }
}
