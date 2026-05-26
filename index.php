<?php
// Main landing and entry point route router for NOXARA
// Checks session states and directs clients to the corresponding user dashboards or auth pages.

require_once __DIR__ . '/includes/session.php';
require_once __DIR__ . '/includes/helpers.php';

// Check if user session already activated
if (isUserLoggedIn()) {
    redirect('/pages/user/dashboard.php');
} else if (isAdminLoggedIn()) {
    redirect('/pages/admin/dashboard.php');
} else {
    redirect('/pages/auth/login.php');
}
