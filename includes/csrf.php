<?php
// Secure CSRF Token generator and Validator

require_once __DIR__ . '/session.php';

/**
 * Generate a cryptographically secure token and save it to session
 * @return string
 */
function generateCSRFToken() {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

/**
 * Get active token value
 * @return string
 */
function getCSRFToken() {
    return generateCSRFToken();
}

/**
 * Validate submitted target token against session token
 * @param string|null $submittedToken
 * @return bool
 */
function validateCSRFToken($submittedToken) {
    if (empty($_SESSION['csrf_token']) || empty($submittedToken)) {
        return false;
    }
    return hash_equals($_SESSION['csrf_token'], $submittedToken);
}

/**
 * Return hidden input HTML containing CSRF token
 * @return string
 */
function csrfField() {
    return '<input type="hidden" name="csrf_token" value="' . htmlspecialchars(getCSRFToken()) . '">';
}
