<?php
// Session configuration and secure starting sequence
// Prevents high-jacking, session fixation and cookie modification

if (session_status() == PHP_SESSION_NONE) {
    // Session configurations for PHP 8.2 deployment
    ini_set('session.cookie_httponly', 1);
    ini_set('session.use_only_cookies', 1);
    
    // Cookie secure flag - set to true if running under SSL/HTTPS on aaPanel
    $appConfig = require __DIR__ . '/../config/app.php';
    $isSecure = (strpos($appConfig['app_url'], 'https://') === 0);
    ini_set('session.cookie_secure', $isSecure ? 1 : 0);
    
    // SameSite Cookie protection
    ini_set('session.cookie_samesite', 'Lax');

    session_start();
}

/**
 * Check if the active session is valid
 * @return bool
 */
function isUserLoggedIn() {
    return isset($_SESSION['user_id']) && !empty($_SESSION['user_id']);
}

/**
 * Check if an administrator is logged in
 * @return bool
 */
function isAdminLoggedIn() {
    return isset($_SESSION['admin_id']) && !empty($_SESSION['admin_id']);
}

/**
 * Require User Authentication helper
 */
function requireUserAuth() {
    if (!isUserLoggedIn()) {
        header("Location: /pages/auth/login.php");
        exit;
    }
}

/**
 * Require Admin Authentication helper
 */
function requireAdminAuth() {
    if (!isAdminLoggedIn()) {
        header("Location: /pages/auth/login.php?admin=1");
        exit;
    }
}
