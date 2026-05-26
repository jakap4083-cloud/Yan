<?php
// Automatic Database Schema and Records archiver Cron task
// Backs up tables to /storage/backups/

if (php_sapi_name() !== 'cli') {
    die("Akses ditolak. Berkas ini hanya dapat dijalankan dari aaPanel terminal CLI.");
}

require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/helpers.php';

writeLog('cron_execution.log', "Starting Database Backup Cron task.");

$dbConfig = require __DIR__ . '/../config/database.php';
$backupDir = __DIR__ . '/../storage/backups';

if (!is_dir($backupDir)) {
    mkdir($backupDir, 0755, true);
}

$dateStamp = date('Ymd_His');
$backupFilename = "noxara_db_backup_{$dateStamp}.sql";
$targetPath = "{$backupDir}/{$backupFilename}";

$pdo = getDBConnection();

try {
    // Generate manual SQL dump using PHP since exec() might be blocked in some aaPanel PHP setups
    $tables = [];
    $stmt = $pdo->query("SHOW TABLES");
    while ($row = $stmt->fetch(PDO::FETCH_NUM)) {
        $tables[] = $row[0];
    }
    
    $sqlDump = "-- NOXARA AUTO BACKUP SYSTEM" . PHP_EOL;
    $sqlDump .= "-- DATE: " . date('Y-m-d H:i:s') . PHP_EOL . PHP_EOL;
    $sqlDump .= "SET FOREIGN_KEY_CHECKS=0;" . PHP_EOL . PHP_EOL;
    
    foreach ($tables as $table) {
        $sqlDump .= "DROP TABLE IF EXISTS `{$table}`;" . PHP_EOL;
        
        // Create table SQL format
        $stmtCreate = $pdo->query("SHOW CREATE TABLE `{$table}`");
        $createRow = $stmtCreate->fetch();
        $sqlDump .= $createRow[1] . ";" . PHP_EOL . PHP_EOL;
        
        // Export records dump
        $stmtRows = $pdo->query("SELECT * FROM `{$table}`");
        $rows = $stmtRows->fetchAll(PDO::FETCH_ASSOC);
        
        if (count($rows) > 0) {
            $sqlDump .= "INSERT INTO `{$table}` (";
            $columns = array_keys($rows[0]);
            $sqlDump .= "`" . implode("`, `", $columns) . "`) VALUES " . PHP_EOL;
            
            $valuesList = [];
            foreach ($rows as $row) {
                $escapedValues = [];
                foreach ($row as $val) {
                    if ($val === null) {
                        $escapedValues[] = 'NULL';
                    } else {
                        $escapedValues[] = $pdo->quote($val);
                    }
                }
                $valuesList[] = "(" . implode(", ", $escapedValues) . ")";
            }
            $sqlDump .= implode("," . PHP_EOL, $valuesList) . ";" . PHP_EOL . PHP_EOL;
        }
    }
    
    $sqlDump .= "SET FOREIGN_KEY_CHECKS=1;" . PHP_EOL;
    
    file_put_contents($targetPath, $sqlDump);
    
    $summary = "Database successfully archived into: {$backupFilename} (" . number_format(strlen($sqlDump)/1024, 2) . " KB).";
    
    $stmtCron = $pdo->prepare("INSERT INTO cron_logs (cron_name, status, summary) VALUES ('backup-cron', 'success', ?)");
    $stmtCron->execute([$summary]);
    
    writeLog('cron_backup.log', $summary);
    echo "Database backup cron task completed. $summary\n";
    
} catch (Exception $e) {
    writeLog('cron_error.log', "Backup cron failed: " . $e->getMessage());
    echo "Backup cron failed: " . $e->getMessage() . "\n";
}
