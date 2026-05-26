<?php
// Store management and machine product purchases
// Calculates exact balances splits, handles voucher discounts, and decrements stock levels

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/session.php';
require_once __DIR__ . '/ledger-helper.php';
require_once __DIR__ . '/voucher-helper.php';
require_once __DIR__ . '/referral-helper.php';
require_once __DIR__ . '/helpers.php';

/**
 * Purchase a cloud miner product
 * 
 * @param int $userId Target User ID
 * @param int $productId Target Product ID
 * @param string|null $voucherCode Promotional coupon code
 * @return array ['success' => bool, 'message' => string]
 */
function purchaseProduct($userId, $productId, $voucherCode = null) {
    $pdo = getDBConnection();
    
    try {
        $pdo->beginTransaction();
        
        // 1. Fetch product constraints
        $stmtProd = $pdo->prepare("SELECT * FROM products WHERE id = ? AND is_active = 1 FOR UPDATE");
        $stmtProd->execute([$productId]);
        $product = $stmtProd->fetch();
        
        if (!$product) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Produk miner tidak ditemukan atau sudah dinonaktifkan.'];
        }
        
        if ((int)$product['stock'] <= 0) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Maaf, stok unit miner ini telah habis terjual.'];
        }
        
        $originalPrice = (float)$product['price'];
        $discountAmount = 0.00;
        $voucherId = null;
        
        // 2. Apply coupon if supplied
        if (!empty($voucherCode)) {
            $voucherCheck = validateVoucher($userId, $voucherCode, 'product_discount', $originalPrice);
            if (!$voucherCheck['success']) {
                $pdo->rollBack();
                return ['success' => false, 'message' => $voucherCheck['message']];
            }
            
            $voucher = $voucherCheck['voucher'];
            $voucherId = $voucher['id'];
            
            if ((int)$voucher['is_percent'] === 1) {
                $discountAmount = $originalPrice * ((float)$voucher['value'] / 100.00);
                if ((float)$voucher['max_discount'] > 0.00) {
                    $discountAmount = min($discountAmount, (float)$voucher['max_discount']);
                }
            } else {
                $discountAmount = min((float)$voucher['value'], $originalPrice);
            }
        }
        
        $finalPrice = max(0.00, $originalPrice - $discountAmount);
        
        // 3. Check and load user wallets with lock
        $stmtBalance = $pdo->prepare("SELECT main_balance, bonus_balance FROM balance_accounts WHERE user_id = ? FOR UPDATE");
        $stmtBalance->execute([$userId]);
        $wallet = $stmtBalance->fetch();
        
        if (!$wallet) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Data balance user tidak terdaftar.'];
        }
        
        $bonusBalance = (float)$wallet['bonus_balance'];
        $mainBalance = (float)$wallet['main_balance'];
        
        if (($bonusBalance + $mainBalance) < $finalPrice) {
            $pdo->rollBack();
            return ['success' => false, 'message' => 'Saldo belanja mencukupi gajian/bonus & utama Anda tidak cukup untuk pembelian ini.'];
        }
        
        // 4. Compute balance splits ("Potong saldo bonus dulu, lalu saldo utama")
        $payWithBonus = 0.00;
        $payWithMain = 0.00;
        
        if ($bonusBalance >= $finalPrice) {
            $payWithBonus = $finalPrice;
        } else {
            $payWithBonus = $bonusBalance;
            $payWithMain = $finalPrice - $bonusBalance;
        }
        
        // 5. Deduct ledger balances
        $idempPrefix = "prod_buy_{$userId}_{$productId}_" . time();
        
        if ($payWithBonus > 0.00) {
            $okBonus = recordLedgerTransaction(
                $userId,
                'product_purchase',
                $payWithBonus,
                'bonus',
                'out',
                $productId,
                "{$idempPrefix}_bonus",
                "Pembelian miner '{$product['name']}' dengan Saldo Bonus"
            );
            if (!$okBonus) {
                throw new Exception("Bonus balance ledger debit failed.");
            }
        }
        
        if ($payWithMain > 0.00) {
            $okMain = recordLedgerTransaction(
                $userId,
                'product_purchase',
                $payWithMain,
                'main',
                'out',
                $productId,
                "{$idempPrefix}_main",
                "Pembelian miner '{$product['name']}' dengan Saldo Utama"
            );
            if (!$okMain) {
                throw new Exception("Main balance ledger debit failed.");
            }
        }
        
        // 6. Consume coupon quota
        if ($voucherId !== null) {
            consumeVoucher($pdo, $userId, $voucherId);
        }
        
        // 7. Decrement machine stock
        $stmtDec = $pdo->prepare("UPDATE products SET stock = stock - 1 WHERE id = ?");
        $stmtDec->execute([$productId]);
        
        // 8. Provision Active User Product
        // Duration default matches product duration_days (typically 30)
        $durationDays = (int)$product['duration_days'];
        $activeUntil = date('Y-m-d H:i:s', strtotime("+{$durationDays} days"));
        
        $stmtUserProd = $pdo->prepare("
            INSERT INTO user_products (user_id, product_id, purchased_price, profit_per_day, active_until, status) 
            VALUES (?, ?, ?, ?, ?, 'active')
        ");
        $stmtUserProd->execute([$userId, $productId, $finalPrice, $product['profit_per_day'], $activeUntil]);
        $userProductId = $pdo->lastInsertId();
        
        // 9. Log Purchase Statement
        $stmtInvoice = $pdo->prepare("
            INSERT INTO product_purchases (user_id, product_id, original_price, discount_applied, paid_with_bonus, paid_with_main, voucher_used_code) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmtInvoice->execute([
            $userId, $productId, $originalPrice, $discountAmount, $payWithBonus, $payWithMain, $voucherCode
        ]);
        $purchaseId = $pdo->lastInsertId();
        
        $pdo->commit();
        
        // 10. Process Multi-Level referral commissions after transaction successfully commits
        processProductReferralCommission($newUserId = $userId, $purchaseId, $finalPrice);
        
        writeLog('purchases.log', "User ID: {$userId} bought Miner ID: {$productId}. Purchase ID: {$purchaseId}. Final Price: " . formatRupiah($finalPrice));
        return ['success' => true, 'message' => "Berhasil membeli Produk '{$product['name']}'!"];
        
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('purchases_error.log', "Purchase failed user {$userId} prod {$productId} error: " . $e->getMessage());
        return ['success' => false, 'message' => 'Gagal memproses pembelian karena gangguan internal server.'];
    }
}
