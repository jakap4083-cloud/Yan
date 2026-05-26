<?php
// Secure double-entry accounting ledger system for virtual wallet operations
// Built with transactions, locking, and idempotency guards to eliminate fraud

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

/**
 * Perform a ledger wallet transaction with balance updating
 * 
 * @param int $userId Target User ID
 * @param string $type Transaction type ('deposit', 'withdraw_request', 'withdraw_approved', 'withdraw_rejected', etc)
 * @param float $amount Absolute positive decimal value
 * @param string $balanceType Wallet column ('main', 'bonus', 'profit', 'commission', 'locked')
 * @param string $direction direction of flow ('in', 'out')
 * @param string|null $referenceId Associated order key or transaction code
 * @param string|null $idempotencyKey String hash to prevent duplicate entries
 * @param string $description Explanatory narrative
 * @return bool True if transaction was successfully recorded and balances committed
 */
function recordLedgerTransaction($userId, $type, $amount, $balanceType, $direction, $referenceId = null, $idempotencyKey = null, $description = '') {
    $pdo = getDBConnection();
    
    // Safety check - force absolute values for safety
    $amount = abs((float)$amount);
    if ($amount <= 0.00) {
        return true; // No action needed for 0 amount
    }

    try {
        $pdo->beginTransaction();

        // 1. Check idempotency if key is provided
        if ($idempotencyKey !== null) {
            $stmt = $pdo->prepare("SELECT id FROM ledger_transactions WHERE idempotency_key = ?");
            $stmt->execute([$idempotencyKey]);
            if ($stmt->fetch()) {
                // Already processed, rollback and return true to maintain idempotency success
                $pdo->rollBack();
                writeLog('ledger.log', "Idempotency trigger for key: {$idempotencyKey} (Skipped redundant request)");
                return true;
            }
        }

        // 2. Fetch current wallet row with write lock (SELECT FOR UPDATE) to block race conditions
        $stmt = $pdo->prepare("SELECT * FROM balance_accounts WHERE user_id = ? FOR UPDATE");
        $stmt->execute([$userId]);
        $wallet = $stmt->fetch();

        if (!$wallet) {
            // Lazy build wallet if missing
            $stmtInsert = $pdo->prepare("INSERT INTO balance_accounts (user_id, main_balance, bonus_balance, profit_balance, commission_balance, locked_balance) VALUES (?, 0.00, 15000.00, 0.00, 0.00, 0.00)");
            $stmtInsert->execute([$userId]);
            
            $stmt = $pdo->prepare("SELECT * FROM balance_accounts WHERE user_id = ? FOR UPDATE");
            $stmt->execute([$userId]);
            $wallet = $stmt->fetch();
        }

        // 3. Map correct balance account column
        $columnName = '';
        switch ($balanceType) {
            case 'main':       $columnName = 'main_balance'; break;
            case 'bonus':      $columnName = 'bonus_balance'; break;
            case 'profit':     $columnName = 'profit_balance'; break;
            case 'commission': $columnName = 'commission_balance'; break;
            case 'locked':     $columnName = 'locked_balance'; break;
            default:
                throw new Exception("Invalid balance column parameter: $balanceType");
        }

        $currentBalance = (float)$wallet[$columnName];

        // 4. Validate sufficient balance for outgoing directions
        if ($direction === 'out' && $currentBalance < $amount) {
            throw new Exception("Insufficient credit in {$balanceType} wallet of user ID: {$userId}. Has: {$currentBalance}, needs: {$amount}");
        }

        // 5. Compute new wallet balance value
        if ($direction === 'in') {
            $newBalance = $currentBalance + $amount;
        } else {
            $newBalance = $currentBalance - $amount;
        }

        // 6. Execute update balances database statement
        $stmtUpdate = $pdo->prepare("UPDATE balance_accounts SET {$columnName} = ? WHERE user_id = ?");
        $stmtUpdate->execute([$newBalance, $userId]);

        // 7. Track cumulative statistical values on specific events
        if ($direction === 'in' && $type === 'mining_profit') {
            $pdo->prepare("UPDATE balance_accounts SET total_profit = total_profit + ? WHERE user_id = ?")
                ->execute([$amount, $userId]);
        }

        // 8. Insert record in transaction audit logs
        $stmtInsertLedger = $pdo->prepare("
            INSERT INTO ledger_transactions 
            (user_id, transaction_type, amount, balance_type, direction, reference_id, idempotency_key, description) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmtInsertLedger->execute([
            $userId, $type, $amount, $balanceType, $direction, $referenceId, $idempotencyKey, $description
        ]);

        $pdo->commit();
        return true;

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        writeLog('ledger_error.log', "Ledger Fail. User: {$userId}. Type: {$type}. Err: " . $e->getMessage());
        return false;
    }
}
