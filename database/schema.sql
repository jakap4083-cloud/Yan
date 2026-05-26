-- Database Schema for NOXARA
-- Target Database: MySQL 8.x
-- Storage Engine: InnoDB
-- Character Set: utf8mb4

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Users Table
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `phone` VARCHAR(20) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `referral_code` VARCHAR(20) NOT NULL UNIQUE,
  `referred_by` VARCHAR(20) DEFAULT NULL,
  `status` ENUM('active', 'blocked', 'frozen') DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_username (`username`),
  INDEX idx_email (`email`),
  INDEX idx_phone (`phone`),
  INDEX idx_referral_code (`referral_code`),
  INDEX idx_referred_by (`referred_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Admins Table
DROP TABLE IF EXISTS `admins`;
CREATE TABLE `admins` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('superadmin', 'cs') DEFAULT 'superadmin',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. User Profiles Table
DROP TABLE IF EXISTS `user_profiles`;
CREATE TABLE `user_profiles` (
  `user_id` INT PRIMARY KEY,
  `full_name` VARCHAR(100) NOT NULL,
  `avatar` VARCHAR(255) DEFAULT NULL,
  `last_login` TIMESTAMP NULL DEFAULT NULL,
  `last_login_ip` VARCHAR(45) DEFAULT NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. User Bank Accounts
DROP TABLE IF EXISTS `user_bank_accounts`;
CREATE TABLE `user_bank_accounts` (
  `user_id` INT PRIMARY KEY,
  `bank_name` VARCHAR(50) NOT NULL,
  `account_number` VARCHAR(50) NOT NULL,
  `account_name` VARCHAR(100) NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. User PINs
DROP TABLE IF EXISTS `user_pins`;
CREATE TABLE `user_pins` (
  `user_id` INT PRIMARY KEY,
  `pin_hash` VARCHAR(255) NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. PIN Reset Requests (WhatsApp Redirect)
DROP TABLE IF EXISTS `pin_reset_requests`;
CREATE TABLE `pin_reset_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `status` ENUM('pending', 'completed') DEFAULT 'pending',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Balance Accounts
DROP TABLE IF EXISTS `balance_accounts`;
CREATE TABLE `balance_accounts` (
  `user_id` INT PRIMARY KEY,
  `main_balance` DECIMAL(15,2) DEFAULT 0.00,
  `bonus_balance` DECIMAL(15,2) DEFAULT 15000.00, -- Default register bonus Rp15,000
  `profit_balance` DECIMAL(15,2) DEFAULT 0.00,
  `commission_balance` DECIMAL(15,2) DEFAULT 0.00,
  `locked_balance` DECIMAL(15,2) DEFAULT 0.00,
  `total_profit` DECIMAL(15,2) DEFAULT 0.00,
  `total_topup` DECIMAL(15,2) DEFAULT 0.00, -- Saved to count VIP
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Ledger Transactions (Idempotency and Double-Entry Auditing)
DROP TABLE IF EXISTS `ledger_transactions`;
CREATE TABLE `ledger_transactions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `transaction_type` VARCHAR(50) NOT NULL, -- 'deposit', 'withdraw_request', 'withdraw_approved', 'withdraw_rejected', 'product_purchase', 'mining_profit', 'referral_commission_topup', 'referral_commission_product', 'game_reward', 'daily_bonus', 'voucher_claim'
  `amount` DECIMAL(15,2) NOT NULL,
  `balance_type` ENUM('main', 'bonus', 'profit', 'commission', 'locked') NOT NULL,
  `direction` ENUM('in', 'out') NOT NULL,
  `reference_id` VARCHAR(100) DEFAULT NULL, -- Product purchase id, Topup ID, etc.
  `idempotency_key` VARCHAR(150) UNIQUE DEFAULT NULL,
  `description` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Site Settings Table
DROP TABLE IF EXISTS `site_settings`;
CREATE TABLE `site_settings` (
  `key` VARCHAR(100) PRIMARY KEY,
  `value` TEXT NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Promo Counters
DROP TABLE IF EXISTS `promo_counters`;
CREATE TABLE `promo_counters` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `registered_users` INT DEFAULT 0,
  `total_topup_amount` DECIMAL(20,2) DEFAULT 0.00,
  `total_withdraw_amount` DECIMAL(20,2) DEFAULT 0.00,
  `successful_transactions` INT DEFAULT 0,
  `active_users_today` INT DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Welcome Popup Settings
DROP TABLE IF EXISTS `welcome_popup_settings`;
CREATE TABLE `welcome_popup_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `is_active` TINYINT(1) DEFAULT 1,
  `title` VARCHAR(150) NOT NULL,
  `description` TEXT NOT NULL,
  `image_url` VARCHAR(255) DEFAULT '/uploads/welcome/default.jpg',
  `whatsapp_group_url` VARCHAR(255) NOT NULL,
  `display_mode` ENUM('every_login', 'once_a_day', 'once_until_closed') DEFAULT 'once_until_closed'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Banners Table
DROP TABLE IF EXISTS `banners`;
CREATE TABLE `banners` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `image_url` VARCHAR(255) NOT NULL,
  `link_url` VARCHAR(255) DEFAULT NULL,
  `title` VARCHAR(100) DEFAULT NULL,
  `order_no` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Notifications Table
DROP TABLE IF EXISTS `notifications`;
CREATE TABLE `notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `is_popup` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Information Pages Table
DROP TABLE IF EXISTS `information_pages`;
CREATE TABLE `information_pages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `category` ENUM('usage', 'vip', 'about', 'faq', 'privacy', 'terms') NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `content` TEXT NOT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `order_no` INT DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. App Download Settings
DROP TABLE IF EXISTS `app_download_settings`;
CREATE TABLE `app_download_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `apk_url` VARCHAR(255) NOT NULL,
  `file_size` VARCHAR(20) DEFAULT '15MB',
  `version_code` VARCHAR(20) DEFAULT '1.0.0',
  `update_logs` TEXT DEFAULT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Promos / Events Table
DROP TABLE IF EXISTS `promos`;
CREATE TABLE `promos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(150) NOT NULL,
  `banner_url` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Chat Threads Table (Live Chat)
DROP TABLE IF EXISTS `chat_threads`;
CREATE TABLE `chat_threads` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `status` ENUM('open', 'resolved') DEFAULT 'open',
  `unread_messages_count` INT DEFAULT 0,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Chat Messages Table
DROP TABLE IF EXISTS `chat_messages`;
CREATE TABLE `chat_messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `thread_id` INT NOT NULL,
  `sender` ENUM('user', 'admin') NOT NULL,
  `message` TEXT DEFAULT NULL,
  `file_url` VARCHAR(255) DEFAULT NULL,
  `file_type` VARCHAR(50) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`thread_id`) REFERENCES `chat_threads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. VIP Levels Table
DROP TABLE IF EXISTS `vip_levels`;
CREATE TABLE `vip_levels` (
  `level` INT PRIMARY KEY, -- 0, 1, 2, 3
  `name` VARCHAR(50) NOT NULL,
  `badge_url` VARCHAR(255) DEFAULT NULL,
  `min_topup` DECIMAL(15,2) NOT NULL,
  `min_withdraw` DECIMAL(15,2) NOT NULL,
  `admin_fee_percent` DECIMAL(5,2) NOT NULL,
  `access_voucher` TINYINT(1) DEFAULT 0,
  `access_game` TINYINT(1) DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. User VIP Status Table (Virtual Dynamic or Cached)
DROP TABLE IF EXISTS `user_vip_status`;
CREATE TABLE `user_vip_status` (
  `user_id` INT PRIMARY KEY,
  `current_vip` INT DEFAULT 0,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`current_vip`) REFERENCES `vip_levels` (`level`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. Vouchers Table
DROP TABLE IF EXISTS `vouchers`;
CREATE TABLE `vouchers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `type` ENUM('topup_bonus', 'product_discount', 'balance_claim') NOT NULL,
  `vip_level_req` INT DEFAULT 0,
  `value` DECIMAL(15,2) NOT NULL, -- percentage or fixed money amount
  `is_percent` TINYINT(1) DEFAULT 0,
  `min_transaction` DECIMAL(15,2) DEFAULT 0.00,
  `max_discount` DECIMAL(15,2) DEFAULT 0.00,
  `quota` INT DEFAULT 100,
  `used_count` INT DEFAULT 0,
  `user_limit` INT DEFAULT 1,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. Voucher Usages Table
DROP TABLE IF EXISTS `voucher_usages`;
CREATE TABLE `voucher_usages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `voucher_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `used_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`voucher_id`) REFERENCES `vouchers` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  UNIQUE KEY `idx_user_voucher` (`voucher_id`, `user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. VIP Games Table (Game configuration)
DROP TABLE IF EXISTS `vip_games`;
CREATE TABLE `vip_games` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL, -- 'Gosok Berhadiah', 'Puzzle Simple', 'Tap Koin Jatuh'
  `vip_level_req` INT NOT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `limit_per_day` INT DEFAULT 3,
  `cooldown_seconds` INT DEFAULT 3600,
  `duration_seconds` INT DEFAULT 30,
  `max_reward_per_session` DECIMAL(10,2) DEFAULT 5000.00,
  `max_reward_per_day` DECIMAL(10,2) DEFAULT 15000.00,
  `coin_value` DECIMAL(10,2) DEFAULT 100.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. VIP Game Rewards Configuration (E.g. Scratch possibilities)
DROP TABLE IF EXISTS `vip_game_rewards`;
CREATE TABLE `vip_game_rewards` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `game_id` INT NOT NULL,
  `reward_amount` DECIMAL(10,2) NOT NULL,
  `probability` DECIMAL(5,2) NOT NULL, -- percentage like 25.50
  `is_active` TINYINT(1) DEFAULT 1,
  FOREIGN KEY (`game_id`) REFERENCES `vip_games` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 25. VIP Game Sessions Table
DROP TABLE IF EXISTS `vip_game_sessions`;
CREATE TABLE `vip_game_sessions` (
  `id` VARCHAR(100) PRIMARY KEY, -- Session uuid/token generated server side
  `user_id` INT NOT NULL,
  `game_id` INT NOT NULL,
  `status` ENUM('active', 'completed', 'expired') DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `expires_at` TIMESTAMP NOT NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`game_id`) REFERENCES `vip_games` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 26. VIP Game Plays (Result Logging)
DROP TABLE IF EXISTS `vip_game_plays`;
CREATE TABLE `vip_game_plays` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `game_id` INT NOT NULL,
  `session_id` VARCHAR(100) DEFAULT NULL,
  `reward_earned` DECIMAL(10,2) DEFAULT 0.00,
  `played_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`game_id`) REFERENCES `vip_games` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 27. Daily Bonus Settings
DROP TABLE IF EXISTS `daily_bonus_settings`;
CREATE TABLE `daily_bonus_settings` (
  `day` INT PRIMARY KEY, -- 1 to 7
  `reward_amount` DECIMAL(10,2) NOT NULL,
  `vip_req` INT DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 28. Daily Bonus Claims
DROP TABLE IF EXISTS `daily_bonus_claims`;
CREATE TABLE `daily_bonus_claims` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `day` INT NOT NULL, -- 1 to 7
  `reward_earned` DECIMAL(10,2) NOT NULL,
  `claimed_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  UNIQUE KEY `idx_user_day_claim` (`user_id`, `day`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 29. Product Categories Table
DROP TABLE IF EXISTS `product_categories`;
CREATE TABLE `product_categories` (
  `key` VARCHAR(50) PRIMARY KEY, -- 'biasa', 'medium', 'high'
  `name` VARCHAR(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 30. Products Table
DROP TABLE IF EXISTS `products`;
CREATE TABLE `products` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `category_key` VARCHAR(50) NOT NULL,
  `price` DECIMAL(15,2) NOT NULL,
  `stock` INT NOT NULL DEFAULT 999,
  `profit_per_day` DECIMAL(15,2) NOT NULL,
  `duration_days` INT NOT NULL DEFAULT 30,
  `total_earnings` DECIMAL(15,2) AS (profit_per_day * duration_days) STORED,
  `roi_percent` DECIMAL(10,2) AS ((profit_per_day * duration_days) / price * 100) STORED,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`category_key`) REFERENCES `product_categories` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 31. User Products (Active Purchased Mining Items)
DROP TABLE IF EXISTS `user_products`;
CREATE TABLE `user_products` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `product_id` INT NOT NULL,
  `purchased_price` DECIMAL(15,2) NOT NULL,
  `profit_per_day` DECIMAL(15,2) NOT NULL,
  `purchased_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `active_until` TIMESTAMP NOT NULL,
  `status` ENUM('active', 'expired') DEFAULT 'active',
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 32. Product Purchases (Invoice Logging)
DROP TABLE IF EXISTS `product_purchases`;
CREATE TABLE `product_purchases` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `product_id` INT NOT NULL,
  `original_price` DECIMAL(15,2) NOT NULL,
  `discount_applied` DECIMAL(15,2) DEFAULT 0.00,
  `paid_with_bonus` DECIMAL(15,2) DEFAULT 0.00,
  `paid_with_main` DECIMAL(15,2) DEFAULT 0.00,
  `voucher_used_code` VARCHAR(50) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 33. Mining Settings Table
DROP TABLE IF EXISTS `mining_settings`;
CREATE TABLE `mining_settings` (
  `key` VARCHAR(100) PRIMARY KEY,
  `value` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 34. Mining sessions (Daily click log per user product)
DROP TABLE IF EXISTS `mining_sessions`;
CREATE TABLE `mining_sessions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `user_product_id` INT NOT NULL,
  `started_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `ends_at` TIMESTAMP NOT NULL,
  `status` ENUM('running', 'completed') DEFAULT 'running',
  `profit_processed` TINYINT(1) DEFAULT 0,
  `processed_at` TIMESTAMP NULL DEFAULT NULL,
  `idempotency_key` VARCHAR(150) UNIQUE DEFAULT NULL, -- Prevent double payout
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_product_id`) REFERENCES `user_products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 35. Mining Profit Logs (Detailed Ledger Reference)
DROP TABLE IF EXISTS `mining_profit_logs`;
CREATE TABLE `mining_profit_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `session_id` INT NOT NULL,
  `profit_amount` DECIMAL(15,2) NOT NULL,
  `logged_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`session_id`) REFERENCES `mining_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 36. Referral Global Settings
DROP TABLE IF EXISTS `referral_settings`;
CREATE TABLE `referral_settings` (
  `key` VARCHAR(100) PRIMARY KEY,
  `value` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 37. Referral Commission Rates (Level 1, 2, 3)
DROP TABLE IF EXISTS `referral_commission_rates`;
CREATE TABLE `referral_commission_rates` (
  `level` INT PRIMARY KEY, -- 1, 2, 3
  `topup_commission_percent` DECIMAL(5,2) NOT NULL, -- e.g. 10.00
  `product_purchase_commission_percent` DECIMAL(5,2) NOT NULL -- e.g. 10.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 38. User Referrals Table (Who referred who)
DROP TABLE IF EXISTS `user_referrals`;
CREATE TABLE `user_referrals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `parent_user_id` INT NOT NULL,
  `child_user_id` INT NOT NULL,
  `level` INT NOT NULL, -- 1, 2, or 3
  FOREIGN KEY (`parent_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`child_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  UNIQUE KEY `idx_parent_child` (`parent_user_id`, `child_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 39. Referral Tree (Ancestry cache for fast queries)
DROP TABLE IF EXISTS `referral_tree`;
CREATE TABLE `referral_tree` (
  `user_id` INT NOT NULL,
  `level_1_parent` INT DEFAULT NULL,
  `level_2_parent` INT DEFAULT NULL,
  `level_3_parent` INT DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 40. Referral Commissions Log
DROP TABLE IF EXISTS `referral_commissions`;
CREATE TABLE `referral_commissions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL, -- Earner
  `source_user_id` INT NOT NULL, -- Triggerer
  `commission_type` ENUM('topup', 'product') NOT NULL,
  `reference_id` INT NOT NULL, -- Topup ID or Purchase ID
  `level` INT NOT NULL,
  `percent_applied` DECIMAL(5,2) NOT NULL,
  `amount_earned` DECIMAL(15,2) NOT NULL,
  `idempotency_key` VARCHAR(150) UNIQUE NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`source_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 41. Cashify Configuration Table
DROP TABLE IF EXISTS `cashify_settings`;
CREATE TABLE `cashify_settings` (
  `key` VARCHAR(100) PRIMARY KEY,
  `value` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 42. Topups (Deposits) Table
DROP TABLE IF EXISTS `topups`;
CREATE TABLE `topups` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `trx_id` VARCHAR(100) NOT NULL UNIQUE, -- Local transaction ID
  `cashify_trx_id` VARCHAR(100) DEFAULT NULL UNIQUE, -- Cashify Transaction ID
  `original_amount` DECIMAL(15,2) NOT NULL,
  `unique_code` INT DEFAULT 0,
  `total_amount` DECIMAL(15,2) NOT NULL,
  `method_ux` VARCHAR(50) NOT NULL, -- Display option (e.g. 'DANA', 'OVO')
  `qr_string` TEXT NOT NULL,
  `voucher_code` VARCHAR(50) DEFAULT NULL,
  `voucher_bonus` DECIMAL(15,2) DEFAULT 0.00,
  `status` ENUM('pending', 'approved', 'expired', 'cancelled') DEFAULT 'pending',
  `expires_at` TIMESTAMP NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 43. Deposit Quick Amounts
DROP TABLE IF EXISTS `deposit_quick_amounts`;
CREATE TABLE `deposit_quick_amounts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `amount` DECIMAL(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 44. Feature Settings (Admin toggles)
DROP TABLE IF EXISTS `feature_settings`;
CREATE TABLE `feature_settings` (
  `feature_key` VARCHAR(100) PRIMARY KEY, -- 'register', 'login', 'deposit', 'withdraw', 'products', 'mining', 'team', 'voucher', 'vip', 'game', 'daily_bonus', 'promo', 'live_chat', 'download_file', 'information', 'notifications', 'welcome_popup'
  `is_enabled` TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 45. Menu Settings (Home grid/Nav toggles)
DROP TABLE IF EXISTS `menu_settings`;
CREATE TABLE `menu_settings` (
  `menu_key` VARCHAR(100) PRIMARY KEY, -- 'vip', 'voucher', 'game', 'daily_bonus', 'contact', 'info', 'download', 'promo', 'home_nav', 'team_nav', 'product_nav', 'mining_nav', 'trans_nav', 'profile_nav'
  `is_enabled` TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 46. Maintenance Settings
DROP TABLE IF EXISTS `maintenance_settings`;
CREATE TABLE `maintenance_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `is_maintenance` TINYINT(1) DEFAULT 0,
  `maintenance_message` TEXT,
  `allowed_ips` TEXT -- Comma separated IPs that can bypass maintenance
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 47. Withdrawals Table
DROP TABLE IF EXISTS `withdrawals`;
CREATE TABLE `withdrawals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `trx_id` VARCHAR(100) NOT NULL UNIQUE,
  `amount` DECIMAL(15,2) NOT NULL,
  `admin_fee` DECIMAL(15,2) NOT NULL,
  `net_amount` DECIMAL(15,2) NOT NULL,
  `bank_name` VARCHAR(50) NOT NULL,
  `account_number` VARCHAR(50) NOT NULL,
  `account_name` VARCHAR(100) NOT NULL,
  `status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  `rejection_reason` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 48. Password Reset Requests
DROP TABLE IF EXISTS `password_resets`;
CREATE TABLE `password_resets` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `token` VARCHAR(100) NOT NULL UNIQUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 49. Static Table for Deposit UX Choices
DROP TABLE IF EXISTS `deposit_display_methods`;
CREATE TABLE `deposit_display_methods` (
  `key` VARCHAR(50) PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL,
  `icon_code` VARCHAR(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 50. Audit Logs
DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `actor_type` ENUM('user', 'admin', 'system') NOT NULL,
  `actor_id` INT DEFAULT NULL,
  `action` VARCHAR(100) NOT NULL,
  `details` TEXT,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 51. Cron Execution Logs
DROP TABLE IF EXISTS `cron_logs`;
CREATE TABLE `cron_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `cron_name` VARCHAR(100) NOT NULL,
  `status` ENUM('success', 'failed') NOT NULL,
  `summary` TEXT,
  `executed_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
