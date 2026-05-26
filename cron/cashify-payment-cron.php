<?php
// Cashify Payment auto-polling check Cron task
// Runs periodically (e.g., every minute) from aaPanel CLI to check status of unpaid invoices

if (php_sapi_name() !== 'cli') {
    die("Akses ditolak. Berkas ini hanya dapat dijalankan dari aaPanel terminal CLI.");
}

require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/topup-helper.php';
require_once __DIR__ . '/../includes/helpers.php';

writeLog('cron_execution.log', "Starting Cashify Payments Poller Cron task.");

$pdo = getDBConnection();
$verifiedCount = 0;
$paidCount = 0;

try {
    // Collect all pending topups that are not yet expired
    $stmt = $pdo->prepare("SELECT id, trx_id FROM topups WHERE status = 'pending' AND expires_at > NOW()");
    $stmt->execute();
    $pendings = $stmt->fetchAll();
    
    foreach ($pendings as $p) {
        $verifiedCount++;
        $statusCheck = verifyCashifyPaymentStatus($p['id']);
        if (isset($statusCheck['paid']) && $statusCheck['paid'] === true) {
            $paidCount++;
        }
    }
    
    // Save report log
    $summary = "Checked $verifiedCount invoices. Paid count disbursed: $paidCount.";
    $stmtCron = $pdo->prepare("INSERT INTO cron_logs (cron_name, status, summary) VALUES ('cashify-payment-cron', 'success', ?)");
    $stmtCron->execute([$summary]);
    
    echo "Cashify payments poller cron task completed. $summary\n";
    
} catch (Exception $e) {
    writeLog('cron_error.log', "Cashify payment cron crash: " . $e->getMessage());
    echo "Cashify payment cron crash: " . $e->getMessage() . "\n";
}
