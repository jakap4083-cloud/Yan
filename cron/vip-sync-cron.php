<?php
// Global Users VIP Synchronization Cron Task
// Audits list of users to sync VIP tier alignment based on current actual approved topup sums

if (php_sapi_name() !== 'cli') {
    die("Akses ditolak. Berkas ini hanya dapat dijalankan dari aaPanel terminal CLI.");
}

require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/vip-helper.php';
require_once __DIR__ . '/../includes/helpers.php';

writeLog('cron_execution.log', "Starting VIP Levels Synchronizer Cron task.");

$pdo = getDBConnection();
$usersProcessed = 0;

try {
    // Collect active user IDs
    $stmt = $pdo->prepare("SELECT id FROM users WHERE status != 'blocked'");
    $stmt->execute();
    $users = $stmt->fetchAll();
    
    foreach ($users as $u) {
        syncUserVIP($u['id']);
        $usersProcessed++;
    }
    
    // Save report log
    $summary = "Audited and synchronized $usersProcessed active users VIP statuses.";
    $stmtCron = $pdo->prepare("INSERT INTO cron_logs (cron_name, status, summary) VALUES ('vip-sync-cron', 'success', ?)");
    $stmtCron->execute([$summary]);
    
    echo "VIP synchronization cron task completed. $summary\n";
    
} catch (Exception $e) {
    writeLog('cron_error.log', "VIP sync cron crash: " . $e->getMessage());
    echo "VIP sync cron crash: " . $e->getMessage() . "\n";
}
