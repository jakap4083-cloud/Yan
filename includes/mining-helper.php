<?php
// Cloud Mining click, status, countdown and profits manager.
// Ensures strict server-side timezone reset at 00:01 and limits mining runs to 1 per machine per day.

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/ledger-helper.php';
require_once __DIR__ . '/helpers.php';

/**
 * Initialize a 2-hour mining run for an owned active machine
 * 
 * @param int $userId Active User ID
 * @param int $userProductId User Product ID
 * @return array ['success' => bool, 'message' => string]
 */
function startMiningSession($userId, $userProductId) {
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        // 1. Validate active ownership and status
        $stmtOwner = $pdo->prepare("
            SELECT up.*, p.name 
            FROM user_products up
            JOIN products p ON up.product_id = p.id
            WHERE up.id = ? AND up.user_id = ? AND up.status = 'active' FOR UPDATE
        ");
        $stmtOwner->execute([$userProductId, $userId]);
        $userProd = $stmtOwner->fetch();
        
        if (!$userProd) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Rangkaian penambang tidak aktif atau tidak dimiliki.'];
        }
        
        // Validate user product expiration date
        if (time() > strtotime($userProd['active_until'])) {
            $pdo->prepare("UPDATE user_products SET status = 'expired' WHERE id = ?")->execute([$userProductId]);
            $pdo->commit();
            return ['success' => false, 'message' => 'Durasi kontrak mesin penambang ini telah kadaluarsa.'];
        }
        
        // 2. Enforce "1-run-per-device-per-day" check based on VPS timezone
        $todayStart = date('Y-m-d 00:01:00');
        $todayEnd = date('Y-m-d 23:59:59');
        
        $stmtCheck = $pdo->prepare("
            SELECT id FROM mining_sessions 
            WHERE user_product_id = ? AND started_at BETWEEN ? AND ?
        ");
        $stmtCheck->execute([$userProductId, $todayStart, $todayEnd]);
        if ($stmtCheck->fetch()) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Mesin penambang ini sudah dioperasikan hari ini. Mulai kembali esok hari selepas jam 00:01 server.'];
        }
        
        // 3. Initiate mining timers (Default countdown: 2 hours)
        $durationHours = 2;
        $endsAt = date('Y-m-d H:i:s', time() + ($durationHours * 3600));
        
        $stmtInsert = $pdo->prepare("
            INSERT INTO mining_sessions (user_id, user_product_id, started_at, ends_at, status, profit_processed) 
            VALUES (?, ?, NOW(), ?, 'running', 0)
        ");
        $stmtInsert->execute([$userId, $userProductId, $endsAt]);
        
        $pdo->commit();
        writeLog('mining.log', "User ID: {$userId} started Miner run on device ID: {$userProductId}. Ends: {$endsAt}");
        return ['success' => true, 'message' => 'Mesin pertambangan awan berhasil dinyalakan! Hitung mundur 2 jam dimulai.'];
        
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('mining_error.log', "Mining starting failed: " . $e->getMessage());
        return ['success' => false, 'message' => 'Pemuatan sasis mesin bermasalah, silakan refresh.'];
    }
}

/**
 * Handle manual profit claim if cron delay occurs
 * 
 * @param int $userId User ID
 * @param int $sessionId Active Mining Session ID
 * @return array ['success' => bool, 'message' => string, 'profit' => float]
 */
function claimMiningProfit($userId, $sessionId) {
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        $stmtSes = $pdo->prepare("
            SELECT ms.*, up.profit_per_day, p.name 
            FROM mining_sessions ms
            JOIN user_products up ON ms.user_product_id = up.id
            JOIN products p ON up.product_id = p.id
            WHERE ms.id = ? AND ms.user_id = ? AND ms.status = 'running' FOR UPDATE
        ");
        $stmtSes->execute([$sessionId, $userId]);
        $session = $stmtSes->fetch();
        
        if (!$session) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Sesi penambangan tidak ditemukan, masih berjalan, atau sudah diklaim.', 'profit' => 0.00];
        }
        
        // Verify time countdown has passed completely
        if (time() < strtotime($session['ends_at'])) {
            $pdo->rollBack();
            $remaining = strtotime($session['ends_at']) - time();
            $minLeft = ceil($remaining / 60);
            return ['success' => false, 'message' => "Proses ekstraksi koin sedang dilakukan. Silakan tunggu {$minLeft} menit lagi.", 'profit' => 0.00];
        }
        
        $profitEarned = (float)$session['profit_per_day'];
        $idempotencyKey = "mining_profit_claim_{$sessionId}";
        
        // Finalize payout into Ledger
        // Profit balance goes to profit_balance wallet column
        $okLedger = recordLedgerTransaction(
            $userId,
            'mining_profit',
            $profitEarned,
            'profit',
            'in',
            $sessionId,
            $idempotencyKey,
            "Profit Harian Penambangan '{$session['name']}'"
        );
        
        if (!$okLedger) {
            throw new Exception("Mining profit ledger allocation failed.");
        }
        
        // Log detailed profit metadata table
        $stmtProfitLog = $pdo->prepare("INSERT INTO mining_profit_logs (user_id, session_id, profit_amount) VALUES (?, ?, ?)");
        $stmtProfitLog->execute([$userId, $sessionId, $profitEarned]);
        
        // Complete session
        $stmtComplete = $pdo->prepare("UPDATE mining_sessions SET status = 'completed', profit_processed = 1, processed_at = NOW(), idempotency_key = ? WHERE id = ?");
        $stmtComplete->execute([$idempotencyKey, $sessionId]);
        
        $pdo->commit();
        writeLog('mining.log', "User ID: {$userId} manual claimed profit for session {$sessionId}. Earned: " . formatRupiah($profitEarned));
        return ['success' => true, 'message' => "Berhasil menarik profit pertambangan " . formatRupiah($profitEarned), 'profit' => $profitEarned];
        
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('mining_error.log', "Mining manual profit claim error: " . $e->getMessage());
        return ['success' => false, 'message' => 'Kesalahan ketika mendepositokan profit harian.', 'profit' => 0.00];
    }
}
