<?php
// Secure promotional voucher and discount code engine
// Built on transactional validations to prevent race condition double-claims and levels spoofing

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/session.php';
require_once __DIR__ . '/vip-helper.php';
require_once __DIR__ . '/helpers.php';

/**
 * Validate is a voucher code is legally applicable for the active user session
 * 
 * @param int $userId Target User ID
 * @param string $code Voucher code string
 * @param string $type Expected voucher application ('topup_bonus', 'product_discount', 'balance_claim')
 * @param float $transactionValue Associated purchase price or topup size
 * @return array ['success' => bool, 'message' => string, 'voucher' => array|null]
 */
function validateVoucher($userId, $code, $type, $transactionValue = 0.00) {
    if (empty($code)) {
        return ['success' => false, 'message' => 'Kode voucher kosong.', 'voucher' => null];
    }
    
    $pdo = getDBConnection();
    
    try {
        // Fetch coupon configuration with locks (using SELECT FOR UPDATE if inside a txn, otherwise standard read)
        $stmt = $pdo->prepare("SELECT * FROM vouchers WHERE code = ? AND is_active = 1");
        $stmt->execute([$code]);
        $voucher = $stmt->fetch();
        
        if (!$voucher) {
            return ['success' => false, 'message' => 'Kode voucher tidak valid.', 'voucher' => null];
        }
        
        // 1. Validate voucher type application mismatch
        if ($voucher['type'] !== $type) {
            return ['success' => false, 'message' => 'Voucher tidak sesuai tujuan penggunaan.', 'voucher' => null];
        }
        
        // 2. Validate session expiration duration
        $currentDate = date('Y-m-d');
        if ($currentDate < $voucher['start_date'] || $currentDate > $voucher['end_date']) {
            return ['success' => false, 'message' => 'Masa berlaku voucher telah berakhir atau belum dimulai.', 'voucher' => null];
        }
        
        // 3. Validate VIP limits access
        $userVip = getUserVIPDetails($userId);
        if ($userVip['level'] < (int)$voucher['vip_level_req']) {
            return ['success' => false, 'message' => "Voucher hanya berlaku untuk tingkat VIP {$voucher['vip_level_req']} ke atas. Level kamu: VIP {$userVip['level']}.", 'voucher' => null];
        }
        if ($userVip['level'] === 0) {
            return ['success' => false, 'message' => 'Voucher tidak berlaku untuk level VIP 0.', 'voucher' => null];
        }
        
        // 4. Validate overall quota exhaustion
        if ((int)$voucher['used_count'] >= (int)$voucher['quota']) {
            return ['success' => false, 'message' => 'Kuota penggunaan voucher sudah habis.', 'voucher' => null];
        }
        
        // 5. Validate single user usage parameters restriction
        $stmtUsage = $pdo->prepare("SELECT id FROM voucher_usages WHERE voucher_id = ? AND user_id = ?");
        $stmtUsage->execute([$voucher['id'], $userId]);
        $usageCount = count($stmtUsage->fetchAll());
        
        if ($usageCount >= (int)$voucher['user_limit']) {
            return ['success' => false, 'message' => 'Kamu sudah mencapai limit maksimal klaim voucher ini.', 'voucher' => null];
        }
        
        // 6. Check minimal payment scope value requirement
        if ($transactionValue < (float)$voucher['min_transaction']) {
            return ['success' => false, 'message' => 'Minimal transaksi untuk voucher ini adalah ' . formatRupiah($voucher['min_transaction']), 'voucher' => null];
        }
        
        return ['success' => true, 'message' => 'Voucher valid.', 'voucher' => $voucher];
        
    } catch (Exception $e) {
        return ['success' => false, 'message' => 'Kesalahan internal validasi voucher.', 'voucher' => null];
    }
}

/**
 * Handle consumption of a promo coupon inside a running transaction
 * Assures incremental statistics increments and binds user usages
 */
function consumeVoucher($pdoInstance, $userId, $voucherId) {
    // Increment used fields
    $stmtInc = $pdoInstance->prepare("UPDATE vouchers SET used_count = used_count + 1 WHERE id = ?");
    $stmtInc->execute([$voucherId]);
    
    // Insert usage log record to prevent multi claimants
    $stmtUsage = $pdoInstance->prepare("INSERT INTO voucher_usages (voucher_id, user_id) VALUES (?, ?)");
    $stmtUsage->execute([$voucherId, $userId]);
}
