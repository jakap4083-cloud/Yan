<?php
// Automatic VIP Tier Evaluator and Sync Core
// Scans total approved deposit sums of users and promotes them to correct tiers automatically.
// Assures safety against downgrades or balance depletion.

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

/**
 * Audit and elevate user's VIP status dynamically based on historic approved topups
 * 
 * @param int $userId Target User ID
 * @return int The VIP level determined after synchronization (0 to 3)
 */
function syncUserVIP($userId) {
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        // 1. Calculate total approved topup sum for user
        $stmtSum = $pdo->prepare("SELECT SUM(original_amount) as total_approved FROM topups WHERE user_id = ? AND status = 'approved'");
        $stmtSum->execute([$userId]);
        $rowSum = $stmtSum->fetch();
        $totalApproved = $rowSum['total_approved'] !== null ? (float)$rowSum['total_approved'] : 0.00;
        
        // Save to balance_accounts cumulative tracker for performance indexing
        $stmtCache = $pdo->prepare("UPDATE balance_accounts SET total_topup = ? WHERE user_id = ?");
        $stmtCache->execute([$totalApproved, $userId]);
        
        // 2. Fetch all active VIP level requirements in ascending order
        $stmtLevels = $pdo->prepare("SELECT level, min_topup FROM vip_levels WHERE is_active = 1 ORDER BY level DESC");
        $stmtLevels->execute();
        $levelsList = $stmtLevels->fetchAll();
        
        // Determine correct VIP according to total topup
        $targetVip = 0;
        foreach ($levelsList as $lvl) {
            if ($totalApproved >= (float)$lvl['min_topup']) {
                $targetVip = (int)$lvl['level'];
                break; // Found highest applicable VIP rank
            }
        }
        
        // 3. Compare and update user's VIP status if it represents an upgrade
        $stmtCurrent = $pdo->prepare("SELECT current_vip FROM user_vip_status WHERE user_id = ? FOR UPDATE");
        $stmtCurrent->execute([$userId]);
        $currRow = $stmtCurrent->fetch();
        
        if (!$currRow) {
            // Lazy construct row
            $stmtInit = $pdo->prepare("INSERT INTO user_vip_status (user_id, current_vip) VALUES (?, ?)");
            $stmtInit->execute([$userId, $targetVip]);
        } else {
            $currentVip = (int)$currRow['current_vip'];
            // Upgrade only - VIP cannot be downgraded automatically during spending
            if ($targetVip > $currentVip) {
                $stmtUpdate = $pdo->prepare("UPDATE user_vip_status SET current_vip = ? WHERE user_id = ?");
                $stmtUpdate->execute([$targetVip, $userId]);
                
                // Write audit logs
                $logMsg = "User ID: {$userId} upgraded from VIP {$currentVip} to VIP {$targetVip} (Total Topups: " . formatRupiah($totalApproved) . ")";
                $pdo->prepare("INSERT INTO audit_logs (actor_type, actor_id, action, details) VALUES ('system', ?, 'vip_upgrade', ?)")
                    ->execute([$userId, $logMsg]);
                
                writeLog('vip.log', $logMsg);
            } else {
                // Keep target in memory
                $targetVip = $currentVip;
            }
        }
        
        $pdo->commit();
        return $targetVip;
        
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('vip_error.log', "VIP sync fails for user: {$userId}.err: " . $e->getMessage());
        return 0;
    }
}

/**
 * Fetch detailed parameters of user's active VIP tier
 * @param int $userId
 * @return array
 */
function getUserVIPDetails($userId) {
    $pdo = getDBConnection();
    
    // Check active VIP from status
    $stmt = $pdo->prepare("
        SELECT v.* 
        FROM user_vip_status uvs
        JOIN vip_levels v ON uvs.current_vip = v.level
        WHERE uvs.user_id = ?
    ");
    $stmt->execute([$userId]);
    $details = $stmt->fetch();
    
    if (!$details) {
        // Fallback to VIP 0 limits
        $stmtFallback = $pdo->prepare("SELECT * FROM vip_levels WHERE level = 0");
        $stmtFallback->execute();
        return $stmtFallback->fetch();
    }
    
    return $details;
}
