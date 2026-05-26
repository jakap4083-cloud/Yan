-- Database Seed File for NOXARA
-- Executed after schema.sql

SET NAMES utf8mb4;

-- 1. Seed Site Settings
INSERT INTO `site_settings` (`key`, `value`) VALUES
('app_name', 'NOXARA'),
('app_url', 'https://noxara.page'),
('app_timezone', 'Asia/Jakarta'),
('contact_cs_whatsapp', '+6281234567890'),
('contact_group_whatsapp', 'https://chat.whatsapp.com/noxaragroup'),
('maintenance_mode', '0'),
('maintenance_msg', 'Noxara sedang melakukan pemeliharaan server berkala. Silakan kembali lagi nanti.'),
('register_cashback', '15000'), -- Cashback registrasi default Rp15.000
('min_deposit', '50000');

-- 2. Seed Promo Counters (Admin setting variables for promo stats)
INSERT INTO `promo_counters` (`registered_users`, `total_topup_amount`, `total_withdraw_amount`, `successful_transactions`, `active_users_today`) VALUES
(14820, 1420500000.00, 856400000.00, 24890, 3120);

-- 3. Seed VIP Levels
INSERT INTO `vip_levels` (`level`, `name`, `badge_url`, `min_topup`, `min_withdraw`, `admin_fee_percent`, `access_voucher`, `access_game`, `is_active`) VALUES
(0, 'VIP 0', '/assets/icons/vip0.svg', 0.00, 100000.00, 10.00, 0, 0, 1),
(1, 'VIP 1', '/assets/icons/vip1.svg', 50000.00, 50000.00, 5.00, 1, 1, 1),
(2, 'VIP 2', '/assets/icons/vip2.svg', 100000.00, 30000.00, 3.00, 1, 1, 1),
(3, 'VIP 3', '/assets/icons/vip3.svg', 1000000.00, 0.00, 0.00, 1, 1, 1);

-- 4. Seed Product Categories
INSERT INTO `product_categories` (`key`, `name`) VALUES
('biasa', 'Biasa'),
('medium', 'Medium'),
('high', 'High');

-- 5. Seed Products (5 per category as specified)
INSERT INTO `products` (`name`, `category_key`, `price`, `stock`, `profit_per_day`, `duration_days`, `is_active`) VALUES
-- Biasa Category
('Noxara Basic Miner 1', 'biasa', 50000.00, 500, 2000.00, 30, 1),
('Noxara Basic Miner 2', 'biasa', 100000.00, 500, 4500.00, 30, 1),
('Noxara Basic Miner 3', 'biasa', 200000.00, 500, 9500.00, 30, 1),
('Noxara Basic Miner 4', 'biasa', 300000.00, 500, 15000.00, 30, 1),
('Noxara Basic Miner 5', 'biasa', 500000.00, 500, 26000.00, 30, 1),

-- Medium Category
('Noxara Medium Miner 1', 'medium', 1000000.00, 300, 55000.00, 30, 1),
('Noxara Medium Miner 2', 'medium', 2000000.00, 300, 115000.00, 30, 1),
('Noxara Medium Miner 3', 'medium', 3000000.00, 300, 180000.00, 30, 1),
('Noxara Medium Miner 4', 'medium', 5000000.00, 200, 310000.00, 30, 1),
('Noxara Medium Miner 5', 'medium', 8000000.00, 150, 510000.00, 30, 1),

-- High Category
('Noxara High Miner 1', 'high', 10000000.00, 100, 680000.00, 30, 1),
('Noxara High Miner 2', 'high', 15000000.00, 80, 1050000.00, 30, 1),
('Noxara High Miner 3', 'high', 20000000.00, 50, 1450000.00, 30, 1),
('Noxara High Miner 4', 'high', 30000000.00, 30, 2250000.00, 30, 1),
('Noxara High Miner 5', 'high', 50000000.00, 10, 3950000.00, 30, 1);

-- 6. Seed Features Settings
INSERT INTO `feature_settings` (`feature_key`, `is_enabled`) VALUES
('register', 1),
('login', 1),
('deposit', 1),
('withdraw', 1),
('products', 1),
('mining', 1),
('team', 1),
('voucher', 1),
('vip', 1),
('game', 1),
('daily_bonus', 1),
('promo', 1),
('live_chat', 1),
('download_file', 1),
('information', 1),
('notifications', 1),
('welcome_popup', 1);

-- 7. Seed Menus Settings
INSERT INTO `menu_settings` (`menu_key`, `is_enabled`) VALUES
('vip', 1),
('voucher', 1),
('game', 1),
('daily_bonus', 1),
('contact', 1),
('info', 1),
('download', 1),
('promo', 1),
('home_nav', 1),
('team_nav', 1),
('product_nav', 1),
('mining_nav', 1),
('trans_nav', 1),
('profile_nav', 1);

-- 8. Seed Default Admin
-- Username: admin / Password: passwordadmin (will seed a standard hashed password)
-- Password hashed with PASSWORD_DEFAULT: '$2y$10$wT8KzU70K14rUuKNoGfK/eFfG24W16Y9H1g1e69K.4C1pZ6q6XgI2' (password: Jakakece12)
INSERT INTO `admins` (`username`, `email`, `password`, `role`) VALUES
('admin', 'admin@noxara.page', '$2y$10$7R817m5302LskL0uBOn5lOWe.p8/2aH58eHqfe7nS.v6OAtN8JgYq', 'superadmin');

-- 9. Seed Cashify Default configuration
INSERT INTO `cashify_settings` (`key`, `value`) VALUES
('base_url', 'https://cashify.my.id'),
('api_version', 'v2'),
('qris_id', '1b935c41-bf43-4075-8f57-56b6cbfa2d07'),
('license_key', 'cashify_261885e5c5f830e68f929de05e3bfdf72e118d859edc5419472f79a813eed3ea'),
('webhook_secret', ''),
('package_ids', '["com.orderkuota.app"]'),
('qr_type', 'static'),
('payment_method', 'qris'),
('use_qris', '1'),
('use_unique_code', '1'),
('expired_minutes', '15'),
('polling_interval', '5'),
('max_attempts', '180');

-- 10. Seed Welcome Popup Configuration
INSERT INTO `welcome_popup_settings` (`is_active`, `title`, `description`, `image_url`, `whatsapp_group_url`, `display_mode`) VALUES
(1, 'Selamat Datang di Platform NOXARA', 'Raih profit harian bersama ribuan investor terpercaya di NOXARA. Jalankan mesin penambang awan Anda secara otomatis setiap hari secara aman dan transparan. Gabung ke grup WhatsApp resmi kami untuk info promo terbaru!', '/uploads/welcome/banner.jpg', 'https://chat.whatsapp.com/noxaragroup', 'once_until_closed');

-- 11. Seed Default Banners (Slider)
INSERT INTO `banners` (`image_url`, `link_url`, `title`, `order_no`, `is_active`) VALUES
('/uploads/banners/slide1.jpg', '/pages/user/products.php', 'Buka Peluang Investasi Bersama Noxara', 1, 1),
('/uploads/banners/slide2.jpg', '/pages/user/vip.php', 'VIP Privilege Spesial dan Cashback 15k', 2, 1),
('/uploads/banners/slide3.jpg', '/pages/user/game_scratch.php', 'Mini Game Gosok Berhadiah Bonus Instan', 3, 1);

-- 12. Seed Quick Deposit Amounts
INSERT INTO `deposit_quick_amounts` (`amount`) VALUES
(50000.00),
(100000.00),
(200000.00),
(500000.00),
(1000000.00);

-- 13. Seed Display Methods for UX
INSERT INTO `deposit_display_methods` (`key`, `name`, `icon_code`) VALUES
('BCA', 'Bank BCA', 'bca'),
('BNI', 'Bank BNI', 'bni'),
('BRI', 'Bank BRI', 'bri'),
('Mandiri', 'Bank Mandiri', 'mandiri'),
('DANA', 'DANA E-Wallet', 'dana'),
('OVO', 'OVO E-Wallet', 'ovo'),
('GoPay', 'GoPay E-Wallet', 'gopay'),
('LinkAja', 'LinkAja', 'linkaja');

-- 14. Seed Information Pages content
INSERT INTO `information_pages` (`category`, `title`, `content`, `is_active`, `order_no`) VALUES
('usage', 'Cara Berinvestasi dan Menambang', '1. Silakan lakukan isi ulang terlebih dahulu melalui menu Isi Ulang.\r\n2. Buka menu Produk (Simbol +) di bilah navigasi bawah.\r\n3. Pilih Miner yang sesuai, klik Beli, lalu potong saldo bonus/utama.\r\n4. Buka menu Mining, lalu klik tombol "Mulai Mining" untuk memulai hitung mundur 2 jam.\r\n5. Setelah hitung mundur habis, Anda dapat mengklaim profit harian Anda.', 1, 1),
('vip', 'Sistem Level VIP dan Keuntungan', 'Ada 4 tingkatan VIP di NOXARA:\r\n- VIP 0: Status bawaan pendaftaran awal. Biaya penarikan 10%, minimal Rp100.000, tidak bisa main game.\r\n- VIP 1: Total isi ulang disetujui >= Rp50.000. Biaya penarikan turun jadi 5%, min withdraw Rp50.000, akses game Gosok.\r\n- VIP 2: Total isi ulang disetujui >= Rp100.000. Biaya penarikan turun jadi 3%, min withdraw Rp30.000, akses game Puzzle.\r\n- VIP 3: Total isi ulang disetujui >= Rp1.000.000. Biaya penarikan 0%, tanpa minimal penarikan, akses game Tap Koin.', 1, 2),
('about', 'Tentang Perusahaan NOXARA Corp', 'NOXARA adalah salah satu pelopor industri teknologi penambangan awan (Cloud Mining) modern berbasis di Asia Tenggara. Berdiri untuk menyederhanakan akses investasi hardware crypto dengan kemudahan penambangan satu klik.', 1, 3),
('faq', 'Apakah saldo bonus pendaftaran Rp15.000 bisa ditarik?', 'Tidak. Saldo bonus pendaftaran Rp15.000 khusus digunakan untuk menambah daya beli produk pertambangan. Anda dapat melengkapinya menggunakan Saldo Utama untuk memulai pembelian produk miner.', 1, 4),
('faq', 'Berapa lama waktu penarikan dana diproses oleh Admin?', 'Penarikan dana diproses secara manual oleh administrator dalam jangka waktu 1 s/d 12 jam setelah diajukan pada hari kerja.', 1, 5),
('privacy', 'Kebijakan Privasi Pengguna', 'Kami berkomitmen menjaga kerahasiaan data pribadi, nomor rekening, PIN, dan sejarah transaksi pengguna dari pihak luar dengan enkripsi standar industri.', 1, 6),
('terms', 'Syarat dan Ketentuan Layanan', 'Pengguna dilarang melakukan aktivitas kecurangan, mendaftarkan banyak akun di bawah referral sendiri (farming), atau mengeksploitasi bug sistem.', 1, 7);

-- 15. Seed VIP Games
INSERT INTO `vip_games` (`name`, `vip_level_req`, `is_active`, `limit_per_day`, `cooldown_seconds`, `duration_seconds`, `max_reward_per_session`, `max_reward_per_day`, `coin_value`) VALUES
('Gosok Berhadiah', 1, 1, 3, 3600, 0, 1000.00, 3000.00, 0.00),
('Puzzle Simple', 2, 1, 2, 7200, 60, 2500.00, 5000.00, 0.00),
('Tap Koin Jatuh', 3, 1, 2, 14400, 30, 5000.00, 10000.00, 100.00);

-- 16. Seed Game Rewards (For Gosok Berhadiah Vip1)
INSERT INTO `vip_game_rewards` (`game_id`, `reward_amount`, `probability`, `is_active`) VALUES
(1, 100.00, 30.00, 1),
(1, 250.00, 30.00, 1),
(1, 500.00, 25.00, 1),
(1, 1000.00, 10.00, 1),
(1, 0.00, 5.00, 1); -- 5% chance of zonk

-- 17. Seed Daily Bonus settings for 7 days
INSERT INTO `daily_bonus_settings` (`day`, `reward_amount`, `vip_req`) VALUES
(1, 500.00, 0),
(2, 500.00, 0),
(3, 1000.00, 0),
(4, 1000.00, 0),
(5, 1500.00, 0),
(6, 1500.00, 0),
(7, 3000.00, 0);

-- 18. Seed App Download Settings
INSERT INTO `app_download_settings` (`apk_url`, `file_size`, `version_code`, `update_logs`) VALUES
('/uploads/app/noxara-release-v1.apk', '24.2 MB', '1.0.2', 'Perbaikan bug minor, pembaruan skema UI Teal Ocean Premium, dan akselerasi proses request QRIS Cashify.');

-- 19. Seed Referral rates for Level 1, 2, 3
INSERT INTO `referral_commission_rates` (`level`, `topup_commission_percent`, `product_purchase_commission_percent`) VALUES
(1, 10.00, 10.00),
(2, 5.00, 4.00),
(3, 2.00, 1.00);

-- 20. Seed Promos / Events
INSERT INTO `promos` (`title`, `banner_url`, `description`, `start_date`, `end_date`, `is_active`) VALUES
('Mega Bonus Top Up VIP Spesial', '/uploads/promos/promo1.jpg', 'Dapatkan cashback tambahan 10% saldo utama pada setiap transaksi isi ulang minimal Rp200.000 selama pekan kejutan.', '2026-05-01', '2026-06-30', 1),
('Rabat Tim Spektakuler Nol Batas', '/uploads/promos/promo2.jpg', 'Gaji bulanan agen rujukan rilis! Nikmati komisi multi-tier hingga Level 3 secara real-time langsung ke saldo utama Anda.', '2026-05-15', '2026-07-31', 1);

-- 21. Maintenance check (Enabled ip setup)
INSERT INTO `maintenance_settings` (`is_maintenance`, `maintenance_message`, `allowed_ips`) VALUES
(0, 'Noxara Cloud Server sedang mengoptimalkan gateway perbankan Cashify.', '127.0.0.1');
