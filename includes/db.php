<?php
// PHP Native Database Connection using PDO
// Built for Noxara aaPanel + Nginx Server Sandbox

$dbConfig = require __DIR__ . '/../config/database.php';

try {
    $dsn = "mysql:host=" . $dbConfig['host'] . ";port=" . $dbConfig['port'] . ";dbname=" . $dbConfig['database'] . ";charset=" . $dbConfig['charset'];
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];
    $pdo = new PDO($dsn, $dbConfig['username'], $dbConfig['password'], $options);
} catch (PDOException $e) {
    // Hide details from user but write error to log
    error_log("Noxara PDO DB Connection Error: " . $e->getMessage() . " Code: " . $e->getCode());
    die("Sistem sedang mengalami gangguan teknis hubungi admin.");
}

/**
 * Returns the active PDO database connection
 * @return PDO
 */
function getDBConnection() {
    global $pdo;
    return $pdo;
}
