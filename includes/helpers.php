<?php
// Formatting, logging, validation, and JSON assistance helpers

/**
 * Format numeric value to Indonesian Rupiah currency format (Rp15.000)
 * @param float|int $amount
 * @return string
 */
function formatRupiah($amount) {
    return 'Rp' . number_format($amount, 0, ',', '.');
}

/**
 * Sanitize variables for HTML rendering (anti-XSS)
 * @param string $str
 * @return string
 */
function sanitize($str) {
    return htmlspecialchars($str, ENT_QUOTES, 'UTF-8');
}

/**
 * Append audit or error messages directly to storage logs directory
 * @param string $filename
 * @param string $message
 */
function writeLog($filename, $message) {
    $dir = __DIR__ . '/../storage/logs';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $path = "$dir/$filename";
    $timestamp = date('Y-m-d H:i:s');
    $logLine = "[$timestamp] $message" . PHP_EOL;
    file_put_contents($path, $logLine, FILE_APPEND);
}

/**
 * Deliver standardized secure JSON output
 * @param bool $status
 * @param string $message
 * @param array $data
 */
function outputJSON($status, $message, $data = []) {
    header('Content-Type: application/json');
    echo json_encode(array_merge([
        'success' => $status,
        'message' => $message
    ], $data));
    exit;
}

/**
 * Redirect immediately to a local page routing helper
 * @param string $location
 */
function redirect($location) {
    header("Location: $location");
    exit;
}

/**
 * Rate limiter helper for login/register endpoints
 * @param string $key e.g., 'login', 'register'
 * @param int $maxAttempts e.g., 5
 * @param int $cooldownSeconds e.g., 60
 * @return bool true if request is permitted, false if blocked
 */
function checkRateLimit($key, $maxAttempts = 5, $cooldownSeconds = 60) {
    if (session_status() == PHP_SESSION_NONE) {
        session_start();
    }
    
    $sessKey = "rate_limit_{$key}";
    $now = time();
    
    if (!isset($_SESSION[$sessKey])) {
        $_SESSION[$sessKey] = ['attempts' => 1, 'first_attempt' => $now];
        return true;
    }
    
    $data = $_SESSION[$sessKey];
    
    // Check if cooldown has elapsed
    if ($now - $data['first_attempt'] > $cooldownSeconds) {
        // Reset rate limit tracker
        $_SESSION[$sessKey] = ['attempts' => 1, 'first_attempt' => $now];
        return true;
    }
    
    if ($data['attempts'] >= $maxAttempts) {
        return false;
    }
    
    $_SESSION[$sessKey]['attempts']++;
    return true;
}
