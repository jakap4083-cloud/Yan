<?php
// Global site setting constants and db accessor caching utility

require_once __DIR__ . '/db.php';

$settingsCache = null;

/**
 * Retrieve a specific configuration option from site_settings
 * @param string $key Config parameter key
 * @param mixed $default Fallback value if missing
 * @return string|mixed
 */
function getSiteSetting($key, $default = '') {
    global $settingsCache;
    
    $pdo = getDBConnection();
    
    if ($settingsCache === null) {
        $settingsCache = [];
        try {
            $stmt = $pdo->prepare("SELECT `key`, `value` FROM site_settings");
            $stmt->execute();
            foreach ($stmt->fetchAll() as $row) {
                $settingsCache[$row['key']] = $row['value'];
            }
        } catch (Exception $e) {
            // Log setting reading crash
            error_log("Settings helper read fail: " . $e->getMessage());
        }
    }
    
    return isset($settingsCache[$key]) ? $settingsCache[$key] : $default;
}

/**
 * Update site configuration key in database
 * @param string $key
 * @param string $value
 */
function setSiteSetting($key, $value) {
    global $settingsCache;
    $pdo = getDBConnection();
    
    $stmt = $pdo->prepare("INSERT INTO site_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?, `updated_at` = NOW()");
    $stmt->execute([$key, $value, $value]);
    
    if ($settingsCache !== null) {
        $settingsCache[$key] = $value;
    }
}
