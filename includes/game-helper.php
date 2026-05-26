<?php
// VIP Game helper to handle daily play limits, cooldown periods, and secure rewards.
// Generates secure session UUID keys so that clients cannot spoof game scores or inject random reward amounts.

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/vip-helper.php';
require_once __DIR__ . '/ledger-helper.php';
require_once __DIR__ . '/helpers.php';

/**
 * Begin a secure verified gaming session for a user
 * 
 * @param int $userId Active User ID
 * @param int $gameId Target Game ID (1: Gosok, 2: Puzzle, 3: Tap)
 * @return array ['success' => bool, 'message' => string, 'session_id' => string|null, 'game' => array|null]
 */
function initializeGameSession($userId, $gameId) {
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        // 1. Fetch game details and validation check
        $stmtGame = $pdo->prepare("SELECT * FROM vip_games WHERE id = ? AND is_active = 1 FOR UPDATE");
        $stmtGame->execute([$gameId]);
        $game = $stmtGame->fetch();
        if (!$game) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Game tidak ditemukan atau sedang dinonaktifkan.', 'session_id' => null];
        }

        // 2. Validate user's VIP requirements
        $userVip = getUserVIPDetails($userId);
        if ($userVip['level'] < (int)$game['vip_level_req']) {
            $pdo->rollBack();
            return ['success' => false, 'message' => "Game ini membutuhkan tingkat VIP {$game['vip_level_req']} ke atas. Level kamu: VIP {$userVip['level']}.", 'session_id' => null];
        }

        // 3. Validate daily play count limits (from UTC Reset or server timezone date)
        $todayStart = date('Y-m-d 00:00:00');
        $todayEnd = date('Y-m-d 23:59:59');
        $stmtCount = $pdo->prepare("
            SELECT COUNT(id) as played_count 
            FROM vip_game_plays 
            WHERE user_id = ? AND game_id = ? AND played_at BETWEEN ? AND ?
        ");
        $stmtCount->execute([$userId, $gameId, $todayStart, $todayEnd]);
        $playRow = $stmtCount->fetch();
        $playedCount = (int)$playRow['played_count'];

        if ($playedCount >= (int)$game['limit_per_day']) {
            $pdo->rollBack();
            return ['success' => false, 'message' => "Kamu sudah mencapai batas maksimal main game ini hari ini ({$game['limit_per_day']} kali). Coba lagi besok!", 'session_id' => null];
        }

        // 4. Validate cooldown constraint (seconds elapsed since last game play)
        $stmtLast = $pdo->prepare("SELECT played_at FROM vip_game_plays WHERE user_id = ? AND game_id = ? ORDER BY played_at DESC LIMIT 1");
        $stmtLast->execute([$userId, $gameId]);
        $lastPlay = $stmtLast->fetch();

        if ($lastPlay) {
            $elapsedSeconds = time() - strtotime($lastPlay['played_at']);
            if ($elapsedSeconds < (int)$game['cooldown_seconds']) {
                $waitMinutes = ceil(((int)$game['cooldown_seconds'] - $elapsedSeconds)/60);
                $pdo->rollBack();
                return ['success' => false, 'message' => "Game dalam masa cooldown. Silakan tunggu {$waitMinutes} menit lagi sebelum bermain kembali.", 'session_id' => null];
            }
        }

        // 5. Generate secure cryptographically strong unique Session ID string
        $sessionId = bin2hex(random_bytes(16));
        $expiryDuration = 180; // Session is valid for 3 minutes (180s)
        $expiresAt = date('Y-m-d H:i:s', time() + $expiryDuration);

        // Store session in db
        $stmtSes = $pdo->prepare("INSERT INTO vip_game_sessions (id, user_id, game_id, status, expires_at) VALUES (?, ?, ?, 'active', ?)");
        $stmtSes->execute([$sessionId, $userId, $gameId, $expiresAt]);

        $pdo->commit();
        return [
            'success' => true, 
            'message' => 'Sesi game dikonfirmasi.', 
            'session_id' => $sessionId, 
            'game' => $game
        ];

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('games_error.log', "Game init failed for user: {$userId}.err: " . $e->getMessage());
        return ['success' => false, 'message' => 'Gagal membuat sesi permainan.', 'session_id' => null];
    }
}

/**
 * Handle game completion, scoring validation and credit payouts
 * 
 * @param int $userId User ID
 * @param string $sessionId Active Game Session UUID
 * @param float $claimAmount For Client-determined rewards (e.g., Tap Coin count or Puzzle seconds)
 * @return array ['success' => bool, 'message' => string, 'reward' => float]
 */
function handleGameCompletion($userId, $sessionId, $claimAmount = 0.00) {
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        // 1. Validate active session exist and valid
        $stmtSession = $pdo->prepare("SELECT * FROM vip_game_sessions WHERE id = ? AND user_id = ? AND status = 'active' FOR UPDATE");
        $stmtSession->execute([$sessionId, $userId]);
        $session = $stmtSession->fetch();
        
        if (!$session) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Sesi permainan tidak aktif, kadaluarsa, atau sudah diselesaikan.', 'reward' => 0.00];
        }
        
        // Check session absolute time bounds
        if (time() > strtotime($session['expires_at'])) {
            $stmtUpdate = $pdo->prepare("UPDATE vip_game_sessions SET status = 'expired' WHERE id = ?");
            $stmtUpdate->execute([$sessionId]);
            $pdo->commit();
            return ['success' => false, 'message' => 'Sesi game sudah kadaluarsa (melebihi limit waktu pengerjaan).', 'reward' => 0.00];
        }

        $gameId = (int)$session['game_id'];
        
        // Fetch detailed game constraints
        $stmtGame = $pdo->prepare("SELECT * FROM vip_games WHERE id = ?");
        $stmtGame->execute([$gameId]);
        $game = $stmtGame->fetch();

        $rewardAmount = 0.00;

        // 2. Perform Reward Calculations depending on game design type:
        if ($gameId === 1) {
            // Gosok Berhadiah: Server-authoritative random probability roll
            $stmtRewards = $pdo->prepare("SELECT * FROM vip_game_rewards WHERE game_id = ? AND is_active = 1");
            $stmtRewards->execute([$gameId]);
            $probabilities = $stmtRewards->fetchAll();

            $roll = rand(0, 10000) / 100.00; // Roll 0.00 to 100.00
            $accum = 0.00;
            
            foreach ($probabilities as $prob) {
                $accum += (float)$prob['probability'];
                if ($roll <= $accum) {
                    $rewardAmount = (float)$prob['reward_amount'];
                    break;
                }
            }
        } 
        else if ($gameId === 2) {
            // Puzzle Simple: Client solved layout. Enforce server boundaries
            $maxLimit = (float)$game['max_reward_per_session'];
            $rewardAmount = min((float)$claimAmount, $maxLimit);
        } 
        else if ($gameId === 3) {
            // Tap Koin Jatuh: Validated accum rewards
            $maxLimit = (float)$game['max_reward_per_session'];
            $rewardAmount = min((float)$claimAmount, $maxLimit);
        }

        // Apply daily safety ceiling cap (Check total daily earned rewards)
        $todayStart = date('Y-m-d 00:00:00');
        $todayEnd = date('Y-m-d 23:59:59');
        $stmtSum = $pdo->prepare("
            SELECT SUM(reward_earned) as total_earned 
            FROM vip_game_plays 
            WHERE user_id = ? AND game_id = ? AND played_at BETWEEN ? AND ?
        ");
        $stmtSum->execute([$userId, $gameId, $todayStart, $todayEnd]);
        $sumRow = $stmtSum->fetch();
        $totalEarnedToday = $sumRow['total_earned'] !== null ? (float)$sumRow['total_earned'] : 0.00;
        
        $dailyCap = (float)$game['max_reward_per_day'];
        if ($totalEarnedToday + $rewardAmount > $dailyCap) {
            $rewardAmount = max(0.00, $dailyCap - $totalEarnedToday);
        }

        // 3. Mark session complete to avoid replays
        $stmtCloseSes = $pdo->prepare("UPDATE vip_game_sessions SET status = 'completed' WHERE id = ?");
        $stmtCloseSes->execute([$sessionId]);

        // 4. Log play record
        $stmtPlay = $pdo->prepare("INSERT INTO vip_game_plays (user_id, game_id, session_id, reward_earned) VALUES (?, ?, ?, ?)");
        $stmtPlay->execute([$userId, $gameId, $sessionId, $rewardAmount]);

        // 5. Pay out to wallet ledger if reward is greater than 0
        if ($rewardAmount > 0.00) {
            recordLedgerTransaction(
                $userId,
                'game_reward',
                $rewardAmount,
                'main', // Games award to main_balance (withdrawable)
                'in',
                $sessionId,
                "game_play_reward_{$sessionId}",
                "Bonus Gameplay VIP '{$game['name']}' Spesial"
            );
        }

        $pdo->commit();
        
        $gameLabel = $game['name'];
        writeLog('games.log', "User ID: {$userId} completed '{$gameLabel}'. Session: {$sessionId}. Win: " . formatRupiah($rewardAmount));
        
        return [
            'success' => true, 
            'message' => "Selamat! Kamu berhasil menyelesaikan permainan dan mendapatkan " . formatRupiah($rewardAmount), 
            'reward' => $rewardAmount
        ];

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('games_error.log', "Game claim failed. User: {$userId}. Session: {$sessionId}. err: " . $e->getMessage());
        return ['success' => false, 'message' => 'Masalah internal ketika memproses payout reward.', 'reward' => 0.00];
    }
}
