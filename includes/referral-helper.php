<?php
// Multi-Tier Referral Commission and Affiliate Revenue Distributor
// Processes Level 1 (Direct), Level 2 (Indirect), and Level 3 (Sub-Direct) commissions dynamically.
// Guarantees absolute calculations safety via idempotent database logging key anchors.

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/ledger-helper.php';
require_once __DIR__ . '/helpers.php';

/**
 * Distribute commission on approved deposit/topup events
 * 
 * @param int $topupId Target approved topup ID
 * @param float $topupAmount Topup absolute deposit amount
 */
function processTopupReferralCommission($topupId, $topupAmount) {
    $pdo = getDBConnection();
    
    try {
        // Fetch topup owner
        $stmtTop = $pdo->prepare("SELECT user_id, trx_id FROM topups WHERE id = ?");
        $stmtTop->execute([$topupId]);
        $topup = $stmtTop->fetch();
        if (!$topup) return;
        
        $triggerUserId = (int)$topup['user_id'];
        
        // Load custom level parameters from DB
        $stmtRates = $pdo->prepare("SELECT level, topup_commission_percent FROM referral_commission_rates");
        $stmtRates->execute();
        $rates = [];
        foreach ($stmtRates->fetchAll() as $r) {
            $rates[(int)$r['level']] = (float)$r['topup_commission_percent'];
        }
        
        // Fetch direct ancestors map of triggering user
        $stmtTree = $pdo->prepare("SELECT level_1_parent, level_2_parent, level_3_parent FROM referral_tree WHERE user_id = ?");
        $stmtTree->execute([$triggerUserId]);
        $tree = $stmtTree->fetch();
        if (!$tree) return;
        
        $ancestors = [
            1 => $tree['level_1_parent'] ? (int)$tree['level_1_parent'] : null,
            2 => $tree['level_2_parent'] ? (int)$tree['level_2_parent'] : null,
            3 => $tree['level_3_parent'] ? (int)$tree['level_3_parent'] : null
        ];
        
        // Process each level payout
        foreach ($ancestors as $level => $parentId) {
            if ($parentId === null || !isset($rates[$level])) continue;
            
            $ratePercent = $rates[$level];
            $commissionAmount = $topupAmount * ($ratePercent / 100.00);
            
            if ($commissionAmount <= 0.00) continue;
            
            // Generate strict idempotency keys
            $idempotencyKey = "referral_topup_{$topupId}_{$parentId}_{$level}";
            
            $pdo->beginTransaction();
            
            // Check double-logging
            $stmtCheck = $pdo->prepare("SELECT id FROM referral_commissions WHERE idempotency_key = ?");
            $stmtCheck->execute([$idempotencyKey]);
            if ($stmtCheck->fetch()) {
                $pdo->rollBack();
                continue; // Redundant payout bypassed
            }
            
            // Insert referral commission log record
            $stmtInsert = $pdo->prepare("
                INSERT INTO referral_commissions 
                (user_id, source_user_id, commission_type, reference_id, level, percent_applied, amount_earned, idempotency_key) 
                VALUES (?, ?, 'topup', ?, ?, ?, ?, ?)
            ");
            $stmtInsert->execute([
                $parentId, $triggerUserId, $topupId, $level, $ratePercent, $commissionAmount, $idempotencyKey
            ]);
            
            // Disburse to Earner Wallet Ledger
            // Affiliate commission dispatches in commission_balance column
            recordLedgerTransaction(
                $parentId,
                'referral_commission_topup',
                $commissionAmount,
                'commission',
                'in',
                $topupId,
                $idempotencyKey,
                "Komisi Rabat Isi Ulang L{$level} dari Rujukan ID: {$triggerUserId}"
            );
            
            $pdo->commit();
            writeLog('referrals.log', "Awarded L{$level} TopUp rebate of " . formatRupiah($commissionAmount) . " to User {$parentId} triggered by User {$triggerUserId} deposit {$topupId}");
        }
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('referrals_error.log', "Affiliate TopUp rebate failure: " . $e->getMessage());
    }
}

/**
 * Distribute commission on completed machine purchase events
 * 
 * @param int $buyerUserId Purchaser ID
 * @param int $purchaseId Target invoice ID
 * @param float $purchaseValue Price net values after voucher applied
 */
function processProductReferralCommission($buyerUserId, $purchaseId, $purchaseValue) {
    $pdo = getDBConnection();
    
    try {
        // Load custom level parameters from DB
        $stmtRates = $pdo->prepare("SELECT level, product_purchase_commission_percent FROM referral_commission_rates");
        $stmtRates->execute();
        $rates = [];
        foreach ($stmtRates->fetchAll() as $r) {
            $rates[(int)$r['level']] = (float)$r['product_purchase_commission_percent'];
        }
        
        // Fetch direct ancestors map of buyer
        $stmtTree = $pdo->prepare("SELECT level_1_parent, level_2_parent, level_3_parent FROM referral_tree WHERE user_id = ?");
        $stmtTree->execute([$buyerUserId]);
        $tree = $stmtTree->fetch();
        if (!$tree) return;
        
        $ancestors = [
            1 => $tree['level_1_parent'] ? (int)$tree['level_1_parent'] : null,
            2 => $tree['level_2_parent'] ? (int)$tree['level_2_parent'] : null,
            3 => $tree['level_3_parent'] ? (int)$tree['level_3_parent'] : null
        ];
        
        // Process each level payout
        foreach ($ancestors as $level => $parentId) {
            if ($parentId === null || !isset($rates[$level])) continue;
            
            $ratePercent = $rates[$level];
            $commissionAmount = $purchaseValue * ($ratePercent / 100.00);
            
            if ($commissionAmount <= 0.00) continue;
            
            // Generate strict idempotency keys
            $idempotencyKey = "referral_product_{$purchaseId}_{$parentId}_{$level}";
            
            $pdo->beginTransaction();
            
            // Check double-logging
            $stmtCheck = $pdo->prepare("SELECT id FROM referral_commissions WHERE idempotency_key = ?");
            $stmtCheck->execute([$idempotencyKey]);
            if ($stmtCheck->fetch()) {
                $pdo->rollBack();
                continue;
            }
            
            // Insert referral commission log record
            $stmtInsert = $pdo->prepare("
                INSERT INTO referral_commissions 
                (user_id, source_user_id, commission_type, reference_id, level, percent_applied, amount_earned, idempotency_key) 
                VALUES (?, ?, 'product', ?, ?, ?, ?, ?)
            ");
            $stmtInsert->execute([
                $parentId, $buyerUserId, $purchaseId, $level, $ratePercent, $commissionAmount, $idempotencyKey
            ]);
            
            // Disburse to Earner Wallet Ledger
            recordLedgerTransaction(
                $parentId,
                'referral_commission_product',
                $commissionAmount,
                'commission',
                'in',
                $purchaseId,
                $idempotencyKey,
                "Komisi Rabat Mesin L{$level} dari Rujukan ID: {$buyerUserId}"
            );
            
            $pdo->commit();
            writeLog('referrals.log', "Awarded L{$level} Product purchase rebate of " . formatRupiah($commissionAmount) . " to User {$parentId} triggered by User {$buyerUserId} purchase invoice {$purchaseId}");
        }
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('referrals_error.log', "Affiliate purchase rebate failure: " . $e->getMessage());
    }
}
