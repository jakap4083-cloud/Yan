<?php
// Cloud Mining Payout processing Cron task
// Run from aaPanel shell command line:
// php /www/wwwroot/noxara.page/cron/mining-cron.php

if (php_sapi_name() !== 'cli') {
    die("Akses ditolak. Berkas ini hanya dapat dijalankan dari aaPanel terminal CLI.");
}

require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/ledger-helper.php';
require_once __DIR__ . '/../includes/helpers.php';

writeLog('cron_execution.log', "Starting Mining Automations Cron task.");

$pdo = getDBConnection();
$successCount = 0;
$failCount = 0;

try {
    // 1. Fetch running mining sessions whose countdown timers have elapsed
    $stmt = $pdo->prepare("
        SELECT ms.*, up.profit_per_day, p.name 
        FROM mining_sessions ms
        JOIN user_products up ON ms.user_product_id = up.id
        JOIN products p ON up.product_id = p.id
        WHERE ms.status = 'running' AND ms.ends_at <= NOW() AND ms.profit_processed = 0
    ");
    $stmt->execute();
    $sessions = $stmt->fetchAll();

    foreach ($sessions as $ses) {
        $userId = (int)$ses['user_id'];
        $sessionId = (int)$ses['id'];
        $profit = (float)$ses['profit_per_day'];
        $idempotencyKey = "mining_cron_profit_{$sessionId}";
        
        $pdo->beginTransaction();
        
        try {
            // Distribute profit to wallet Ledger (Profit wallet)
            $okLedger = recordLedgerTransaction(
                $userId,
                'mining_profit',
                $profit,
                'profit',
                'in',
                $sessionId,
                $idempotencyKey,
                "Profit Automasi Miner '{$ses['name']}'"
            );
            
            if (!$okLedger) {
                throw new Exception("Automatic profit credit allocation failed.");
            }
            
            // Log to static log table
            $stmtLog = $pdo->prepare("INSERT INTO mining_profit_logs (user_id, session_id, profit_amount) VALUES (?, ?, ?)");
            $stmtLog->execute([$userId, $sessionId, $profit]);
            
            // Mark session completed
            $stmtUpdate = $pdo->prepare("UPDATE mining_sessions SET status = 'completed', profit_processed = 1, processed_at = NOW(), idempotency_key = ? WHERE id = ?");
            $stmtUpdate->execute([$idempotencyKey, $sessionId]);
            
            $pdo->commit();
            $successCount++;
            writeLog('cron_mining.log', "DISBURSED mining run profit automatically. Session: {$sessionId}. User: {$userId}. Amt: " . formatRupiah($profit));
            
        } catch (Exception $e) {
            $pdo->rollBack();
            $failCount++;
            writeLog('cron_mining_error.log', "Fail session id {$sessionId}: " . $e->getMessage());
        }
    }
    
    // Save execution report log
    $summary = "Success payout count: $successCount. Failed payout count: $failCount.";
    $stmtCron = $pdo->prepare("INSERT INTO cron_logs (cron_name, status, summary) VALUES ('mining-cron', ?, ?)");
    $stmtCron->execute([$failCount === 0 ? 'success' : 'failed', $summary]);
    
    echo "Mining cron task completed. $summary\n";
    
} catch (Exception $e) {
    writeLog('cron_error.log', "Mining cron global crash: " . $e->getMessage());
    echo "Mining cron global crash: " . $e->getMessage() . "\n";
}
