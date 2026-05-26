<?php
// Session-based flash message helper to pass messages across redirects

require_once __DIR__ . '/session.php';

/**
 * Set a flash message
 * @param string $type ('success', 'danger', 'info', 'warning')
 * @param string $message
 */
function setFlash($type, $message) {
    if (!isset($_SESSION['flash'])) {
        $_SESSION['flash'] = [];
    }
    $_SESSION['flash'][$type] = $message;
}

/**
 * Check if a certain flash type has messages
 * @param string $type
 * @return bool
 */
function hasFlash($type) {
    return isset($_SESSION['flash'][$type]);
}

/**
 * Retrieve and consume (destroy) saved flash message of type
 * @param string $type
 * @return string|null
 */
function getFlash($type) {
    if (!hasFlash($type)) {
        return null;
    }
    $message = $_SESSION['flash'][$type];
    unset($_SESSION['flash'][$type]);
    return $message;
}

/**
 * Prints custom toast CSS alert for flash messages in Teal Ocean Theme
 */
function displayFlashToasts() {
    $types = ['success', 'danger', 'info', 'warning'];
    $out = '';
    
    foreach ($types as $type) {
        $msg = getFlash($type);
        if ($msg) {
            $bgColor = 'bg-teal-700';
            $icon = '<svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
            
            if ($type === 'danger') {
                $bgColor = 'bg-red-600';
                $icon = '<svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
            } else if ($type === 'warning') {
                $bgColor = 'bg-orange-500';
                $icon = '<svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>';
            }
            
            $out .= "
            <div class='fixed top-4 left-1/2 -translate-x-1/2 z-50 animate-bounce' style='max-width:380px; width:90%;'>
                <div class='flex items-center {$bgColor} text-white px-4 py-3 rounded-xl shadow-lg border border-teal-500/20'>
                    {$icon}
                    <span class='text-sm font-medium'>" . htmlspecialchars($msg) . "</span>
                </div>
            </div>";
        }
    }
    
    return $out;
}
