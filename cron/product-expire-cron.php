<?php
// Cloud Miner Product Expiry evaluation Cron task
// Run from aaPanel shell command line:
// php /www/wwwroot/noxara.page/cron/product-expire-cron.php

if (php_sapi_name() !== 'cli') {
    die("Akses ditolak. Berkas ini hanya dapat dijalankan dari aaPanel terminal CLI.");
}

require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/helpers.php';

writeLog('cron_execution.log', "Starting Product Expiration Cron task.");

$pdo = getDBConnection();

try {
    $pdo->beginTransaction();
    
    // Scan and close expired products
    $stmt = $pdo->prepare("SELECT id, user_id, product_id FROM user_products WHERE status = 'active' AND active_until <= NOW()");
    $stmt->execute();
    $expiredItems = $stmt->fetchAll();
    
    $closedCount = 0;
    foreach ($expiredItems as $item) {
        $stmtClose = $pdo->prepare("UPDATE user_products SET status = 'expired' WHERE id = ?");
        $stmtClose->execute([$item['id']]);
        
        // Write audit log trail
        $msg = "Kontrak Mesin ID: {$item['id']} (Product ID: {$item['product_id']}) milik User ID: {$item['user_id']} telah expired otomatis.";
        $pdo->prepare("INSERT INTO audit_logs (actor_type, actor_id, action, details) VALUES ('system', ?, 'product_expired', ?)")
            ->execute([$item['user_id'], $msg]);
            
        writeLog('cron_products.log', $msg);
        $closedCount++;
    }
    
    $pdo->commit();
    
    // Save execution report log
    $summary = "Successfully expired $closedCount machine contracts.";
    $stmtCron = $pdo->prepare("INSERT INTO cron_logs (cron_name, status, summary) VALUES ('product-expire-cron', 'success', ?)");
    $stmtCron->execute([$summary]);
    
    echo "Product expire cron task completed. $summary\n";
    
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    writeLog('cron_error.log', "Product expire cron crash: " . $e->getMessage());
    echo "Product expire cron crash: " . $e->getMessage() . "\n";
}
