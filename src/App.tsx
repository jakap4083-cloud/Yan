import React, { useState, useEffect } from 'react';
import { 
  Home, Users, Layers, Cpu, FileSpreadsheet, User, 
  Wallet, Shield, MessageCircle, Copy, CheckCircle2, 
  ExternalLink, LogIn, ChevronRight, UserPlus, Coins,
  AlertTriangle, Lock, Award, HeartHandshake, PhoneCall, Gift, Eye, HelpCircle, Key, Landmark, Settings
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

// Types and helper structures
import { 
  UserAccount, ProductMiner, UserActiveMiner, 
  LedgerTransaction, SiteSettings, AppPromoCounter 
} from './types';

// Modular children panels
import LiveChat from './components/LiveChat';
import GamesSection from './components/GamesSection';
import AdminPanel from './components/AdminPanel';

// Mock Initial Databases mirroring MySQL Seed
const INITIAL_PRODUCTS: ProductMiner[] = [
  { id: 101, name: 'Sasis Antminer S19 Pro 110T', category: 'biasa', price: 150000, stock: 95, profit_per_day: 7500, duration_days: 90, total_earnings: 675000, roi_percent: 450 },
  { id: 102, name: 'Sasis Whatsminer M30S++ 100T', category: 'biasa', price: 300000, stock: 48, profit_per_day: 16000, duration_days: 90, total_earnings: 1440000, roi_percent: 480 },
  { id: 201, name: 'Sasis AvalonMade A1246 85T', category: 'medium', price: 750000, stock: 30, profit_per_day: 42000, duration_days: 120, total_earnings: 5040000, roi_percent: 672 },
  { id: 202, name: 'Sasis Antminer L7 9.5G Doge/LTC', category: 'medium', price: 1500000, stock: 15, profit_per_day: 90000, duration_days: 120, total_earnings: 10800000, roi_percent: 720 },
  { id: 301, name: 'Sasis Goldshell CK KD-Max ASIC', category: 'high', price: 3000000, stock: 10, profit_per_day: 200000, duration_days: 150, total_earnings: 30000000, roi_percent: 1000 },
  { id: 302, name: 'Sasis Bitmain Antminer KA3 166T KDA', category: 'high', price: 5000000, stock: 5, profit_per_day: 350000, duration_days: 180, total_earnings: 63000000, roi_percent: 1260 }
];

const DEFAULT_USER: UserAccount = {
  id: 1,
  username: 'Jaka_Pratama',
  email: 'jaka.pratama@gmail.com',
  phone: '081234567890',
  main_balance: 1250000,
  bonus_balance: 10000,
  profit_balance: 350000,
  commission_balance: 75000,
  locked_balance: 0,
  total_profit: 350000,
  total_topup: 1500000,
  current_vip: 2, // Starts as VIP 2
  referral_code: 'NX8844',
  referred_by: 'NXR_MASTER',
  bank_name: 'BCA (Bank Central Asia)',
  account_number: '8020993184',
  account_name: 'Jaka Pratama',
  has_pin: true,
  pin_hash: '$2b$10$dummy_pin_hash_123456', // Simulated hashed '123456'
  status: 'active',
  created_at: new Date(Date.now() - 30 * 24 * 3600000).toISOString()
};

const INITIAL_SETTINGS: SiteSettings = {
  whatsapp_group_url: 'https://chat.whatsapp.com/JakaNoxaraOfficial',
  cs_whatsapp: 'https://wa.me/6281234567890',
  is_maintenance: false,
  maintenance_message: 'Perbaikan sasis mining rig internal NOXARA sedang berlangsung guna kelancaran gajian. Selesai estimasi jam 18:00 WIB.',
  register_cashback_enabled: true,
  register_cashback_amount: 10000,
  cashify_qris_id: '804819',
  cashify_license_key: 'LIC-NOXARA-CE992'
};

const SEED_TRANSACTIONS: LedgerTransaction[] = [
  { id: 'tx_sd_01', trx_id: 'TX14992', type: 'deposit', amount: 1500000, balance_type: 'main', direction: 'in', reference_id: null, description: 'Isi ulang saldo deposit berhasil via QRIS Cashify', created_at: new Date(Date.now() - 5 * 24 * 3600000).toISOString(), status: 'approved' },
  { id: 'tx_sd_02', trx_id: 'TX14955', type: 'product_purchase', amount: 300000, balance_type: 'main', direction: 'out', reference_id: '102', description: 'Pembelian mesin Whatsminer M30S++', created_at: new Date(Date.now() - 4 * 24 * 3600000).toISOString(), status: 'approved' },
  { id: 'tx_sd_03', trx_id: 'TX14800', type: 'mining_profit', amount: 16000, balance_type: 'profit', direction: 'in', reference_id: 'usr_miner_01', description: 'Gaji harian Whatsminer M30S++ harian', created_at: new Date(Date.now() - 3 * 24 * 3600000).toISOString(), status: 'approved' }
];

export default function App() {
  // App view control
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isLiveChatOpen, setIsLiveChatOpen] = useState(false);
  const [isGamesOpen, setIsGamesOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'team' | 'products' | 'mining' | 'ledger' | 'profile'>('home');
  
  // Auth view switcher
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Input States for logins / registration
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [refInput, setRefInput] = useState('');
  const [captchaNum1, setCaptchaNum1] = useState(0);
  const [captchaNum2, setCaptchaNum2] = useState(0);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Core application database models
  const [user, setUser] = useState<UserAccount | null>(null);
  const [products, setProducts] = useState<ProductMiner[]>([]);
  const [userMiners, setUserMiners] = useState<UserActiveMiner[]>([]);
  const [txList, setTxList] = useState<LedgerTransaction[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(INITIAL_SETTINGS);
  const [promoStats, setPromoStats] = useState<AppPromoCounter>({
    registered_users: 14820,
    total_topup_amount: 1420500000,
    total_withdraw_amount: 856400000,
    successful_transactions: 24890,
    active_users_today: 3120
  });

  // Dynamic lists
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  
  // Custom dialog flags
  const [welcomePopup, setWelcomePopup] = useState(false);
  const [buyProduct, setBuyProduct] = useState<ProductMiner | null>(null);
  const [activeTopupInvoice, setActiveTopupInvoice] = useState<{ id: string; qrString: string; qrisAmount: number; timeSecs: number } | null>(null);
  
  // Checkout coupon variables
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherApplied, setVoucherApplied] = useState<{ is_percent: boolean; value: number; discount: number } | null>(null);

  // Bank Form config
  const [bankFormName, setBankFormName] = useState('');
  const [bankFormNo, setBankFormNo] = useState('');
  const [bankFormOwner, setBankFormOwner] = useState('');
  const [bankFormPass, setBankFormPass] = useState('');

  // Transactions PIN form config
  const [pinFormType, setPinFormType] = useState<'create' | 'change'>('create');
  const [pinNewValue, setPinNewValue] = useState('');
  const [pinConfirmValue, setPinConfirmValue] = useState('');
  const [pinOldValue, setPinOldValue] = useState('');
  const [pinAuthPass, setPinAuthPass] = useState('');

  // Topup request
  const [topupInputVal, setTopupInputVal] = useState('');

  // Withdraw request
  const [withdrawInputVal, setWithdrawInputVal] = useState('');
  const [withdrawPinVal, setWithdrawPinVal] = useState('');

  // Tab filter inside Ledger
  const [ledgerFilter, setLedgerFilter] = useState<string>('all');

  // Trigger Math captcha
  const resetCaptcha = () => {
    setCaptchaNum1(Math.floor(Math.random() * 8) + 2);
    setCaptchaNum2(Math.floor(Math.random() * 8) + 2);
    setCaptchaAnswer('');
  };

  // Initialize and pull Databases from LocalStorage
  useEffect(() => {
    // 1. Initial configuration load
    const savedSettings = localStorage.getItem('noxara_site_settings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    } else {
      localStorage.setItem('noxara_site_settings', JSON.stringify(INITIAL_SETTINGS));
    }

    // 2. Initial products load
    const savedProducts = localStorage.getItem('noxara_products');
    if (savedProducts) {
      setProducts(JSON.parse(savedProducts));
    } else {
      setProducts(INITIAL_PRODUCTS);
      localStorage.setItem('noxara_products', JSON.stringify(INITIAL_PRODUCTS));
    }

    // 3. User mapping load
    const savedUser = localStorage.getItem('noxara_active_user');
    const savedUsersList = localStorage.getItem('noxara_users');
    if (savedUser) {
      const activeU = JSON.parse(savedUser);
      setUser(activeU);
      setIsLoggedIn(true);

      // Autofill Profile bank forms
      setBankFormName(activeU.bank_name || '');
      setBankFormNo(activeU.account_number || '');
      setBankFormOwner(activeU.account_name || '');
      setPinFormType(activeU.has_pin ? 'change' : 'create');
    }
    
    if (savedUsersList) {
      setUsersList(JSON.parse(savedUsersList));
    } else {
      const uList = [DEFAULT_USER];
      setUsersList(uList);
      localStorage.setItem('noxara_users', JSON.stringify(uList));
    }

    // 4. Load miners
    const savedMiners = localStorage.getItem('noxara_user_miners');
    if (savedMiners) {
      setUserMiners(JSON.parse(savedMiners));
    } else {
      const defaultMiners: UserActiveMiner[] = [
        {
          id: 'usr_miner_01',
          product_id: 102,
          name: 'Sasis Whatsminer M30S++ 100T',
          purchased_price: 300000,
          profit_per_day: 16000,
          purchased_at: new Date(Date.now() - 4 * 24 * 3600000).toISOString(),
          active_until: new Date(Date.now() + 86 * 24 * 3600000).toISOString(),
          status: 'active',
          mining_status: 'claimable',
          mining_started_at: new Date(Date.now() - 24 * 3600000).toISOString(),
          mining_ends_at: new Date(Date.now()).toISOString(),
          profit_processed: false
        }
      ];
      setUserMiners(defaultMiners);
      localStorage.setItem('noxara_user_miners', JSON.stringify(defaultMiners));
    }

    // 5. Load Transactions Ledgers
    const savedTxs = localStorage.getItem('noxara_transactions');
    if (savedTxs) {
      setTxList(JSON.parse(savedTxs));
    } else {
      setTxList(SEED_TRANSACTIONS);
      localStorage.setItem('noxara_transactions', JSON.stringify(SEED_TRANSACTIONS));
    }

    // 6. Stats counters load
    const savedStats = localStorage.getItem('noxara_promo_stats');
    if (savedStats) {
      setPromoStats(JSON.parse(savedStats));
    } else {
      localStorage.setItem('noxara_promo_stats', JSON.stringify(promoStats));
    }

    resetCaptcha();
    
    // Automatically trigger welcome popup on home entry
    setWelcomePopup(true);
  }, []);

  // Sync active user to list each time it changes
  const saveStateToStorage = (updatedUser: UserAccount) => {
    setUser(updatedUser);
    localStorage.setItem('noxara_active_user', JSON.stringify(updatedUser));
    
    const updatedList = usersList.map(u => u.id === updatedUser.id ? updatedUser : u);
    setUsersList(updatedList);
    localStorage.setItem('noxara_users', JSON.stringify(updatedList));
  };

  // Mining Countdowns Update Interval each second
  useEffect(() => {
    if (!isLoggedIn) return;
    const interval = setInterval(() => {
      let minersModified = false;
      const parsedTime = Date.now();
      
      const nextMiners = userMiners.map(m => {
        if (m.status === 'active' && m.mining_status === 'running' && m.mining_ends_at) {
          const endsTime = new Date(m.mining_ends_at).getTime();
          if (parsedTime >= endsTime) {
            minersModified = true;
            return {
              ...m,
              mining_status: 'claimable' as const
            };
          }
        }
        return m;
      });

      if (minersModified) {
        setUserMiners(nextMiners);
        localStorage.setItem('noxara_user_miners', JSON.stringify(nextMiners));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [userMiners, isLoggedIn]);

  // Invoice Timer Interval
  useEffect(() => {
    if (!activeTopupInvoice) return;
    const invoiceTimer = setInterval(() => {
      setActiveTopupInvoice(prev => {
        if (!prev) return null;
        if (prev.timeSecs <= 1) {
          clearInterval(invoiceTimer);
          alert('Masa berlaku invoice pembayaran QRIS telah kedaluwarsa.');
          return null;
        }
        return { ...prev, timeSecs: prev.timeSecs - 1 };
      });
    }, 1000);

    return () => clearInterval(invoiceTimer);
  }, [activeTopupInvoice]);

  // Copy referral script
  const copyReferral = (textVal: string) => {
    navigator.clipboard.writeText(textVal);
    alert('Link Referral / Kode berhasil disalin!');
  };

  // AUTH: Login Handle Submission
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim() || !captchaAnswer.trim()) {
      alert('Mohon isi seluruh bidang form.');
      return;
    }

    if (parseInt(captchaAnswer) !== (captchaNum1 + captchaNum2)) {
      alert('Gagal: Jawaban verifikasi hitungan salah.');
      resetCaptcha();
      return;
    }

    // Match users list
    const foundUser = usersList.find(u => u.username === username.trim());
    if (!foundUser) {
      alert('Nama pengguna (username) tidak ditemukan.');
      resetCaptcha();
      return;
    }

    if (foundUser.status === 'blocked') {
      alert('Akun Anda ditangguhkan oleh Administrator.');
      resetCaptcha();
      return;
    }

    // Mock logins verify successful!
    saveStateToStorage(foundUser);
    setIsLoggedIn(true);
    resetCaptcha();
    alert('Log in berhasil! Selamat bekerja di NOXARA Cloud Mining.');
    
    // Autofills profiling bank
    setBankFormName(foundUser.bank_name || '');
    setBankFormNo(foundUser.account_number || '');
    setBankFormOwner(foundUser.account_name || '');
    setPinFormType(foundUser.has_pin ? 'change' : 'create');
  };

  // AUTH: Register Handle Submission
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !phone.trim() || !password.trim()) {
      alert('Mohon lengkapi seluruh kolom formulir.');
      return;
    }

    if (password !== confirmPassword) {
      alert('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    if (parseInt(captchaAnswer) !== (captchaNum1 + captchaNum2)) {
      alert('Verifikasi Captcha Matematika salah.');
      resetCaptcha();
      return;
    }

    if (!termsAccepted) {
      alert('Kamu wajib menyetujui syarat & ketentuan NOXARA sebelum mendaftar.');
      return;
    }

    // Email / phone checks
    const nameConflict = usersList.some(u => u.username === username.trim());
    if (nameConflict) {
      alert('Username sudah terpakai pengguna lain.');
      resetCaptcha();
      return;
    }

    // Register bonus claim
    const award = settings.register_cashback_enabled ? settings.register_cashback_amount : 0;

    const newAcc: UserAccount = {
      id: Date.now(),
      username: username.trim(),
      email: email.trim(),
      phone: phone.trim(),
      main_balance: award,
      bonus_balance: 0,
      profit_balance: 0,
      commission_balance: 0,
      locked_balance: 0,
      total_profit: 0,
      total_topup: 0,
      current_vip: 1, // Start VIP 1
      referral_code: 'NX' + Math.floor(Math.random() * 8999 + 1000),
      referred_by: refInput.trim() || null,
      bank_name: null,
      account_number: null,
      account_name: null,
      has_pin: false,
      pin_hash: null,
      status: 'active',
      created_at: new Date().toISOString()
    };

    const nextUsersList = [...usersList, newAcc];
    setUsersList(nextUsersList);
    localStorage.setItem('noxara_users', JSON.stringify(nextUsersList));

    // Map claim transaction log
    if (award > 0) {
      const bonusTx: LedgerTransaction = {
        id: 'tx_reg_bn_' + Date.now(),
        trx_id: 'REG' + Date.now().toString().slice(-5),
        type: 'daily_bonus',
        amount: award,
        balance_type: 'main',
        direction: 'in',
        reference_id: null,
        description: 'Bonus Pendaftaran Anggota Baru Noxara',
        created_at: new Date().toISOString(),
        status: 'approved'
      };
      
      const nextTxs = [bonusTx, ...txList];
      setTxList(nextTxs);
      localStorage.setItem('noxara_transactions', JSON.stringify(nextTxs));
    }

    setAuthMode('login');
    resetCaptcha();
    alert('Registrasi berhasil! Silakan login menggunakan akun terdaftar.');
  };

  // LOG OUT
  const handleLogout = () => {
    localStorage.removeItem('noxara_active_user');
    setUser(null);
    setIsLoggedIn(false);
  };

  // ACTIONS: Apply Promo Voucher inside Checkout panel
  const handleApplyVoucher = () => {
    if (!voucherCode.trim() || !buyProduct) return;
    
    // Mock Voucher validation check
    const code = voucherCode.trim().toUpperCase();
    if (code === 'DISKON30') {
      const discount = buyProduct.price * 0.30;
      setVoucherApplied({
        is_percent: true,
        value: 30,
        discount: discount
      });
      alert('Kupon diskon 30% successfully applied!');
    } else if (code === 'DISKON10') {
      const discount = buyProduct.price * 0.10;
      setVoucherApplied({
        is_percent: true,
        value: 10,
        discount: discount
      });
      alert('Kupon diskon 10% successfully applied!');
    } else {
      alert('Kode voucher tidak ditemukan atau kadaluwarsa.');
      setVoucherApplied(null);
    }
  };

  // ACTIONS: Final Buy Checkout Contract
  const handleBuyCheckout = () => {
    if (!buyProduct || !user) return;

    const disc = voucherApplied ? voucherApplied.discount : 0;
    const pricePaid = Math.max(0, buyProduct.price - disc);

    if (user.main_balance < pricePaid) {
      alert('Saldo utama Anda tidak mencukupi untuk melakukan pembelian sasis.');
      return;
    }

    // Deduct balances inside Ledger double-entry system
    const nextMain = user.main_balance - pricePaid;
    const nextUser = {
      ...user,
      main_balance: nextMain
    };

    saveStateToStorage(nextUser);

    // Spawn miner sessions
    const timerDays = buyProduct.duration_days;
    const durationMs = 24 * 3600 * 1000; // 24 hours in MS, let's keep it ticking 45 seconds for rapid UI test
    const fakeMiningMs = 45000; // 45 seconds for testing ease so user can see running to claimable!

    const newActive: UserActiveMiner = {
      id: 'mn_rig_' + Date.now(),
      product_id: buyProduct.id,
      name: buyProduct.name,
      purchased_price: pricePaid,
      profit_per_day: buyProduct.profit_per_day,
      purchased_at: new Date().toISOString(),
      active_until: new Date(Date.now() + timerDays * 24 * 3600000).toISOString(),
      status: 'active',
      mining_status: 'running',
      mining_started_at: new Date().toISOString(),
      mining_ends_at: new Date(Date.now() + fakeMiningMs).toISOString(),
      profit_processed: false
    };

    const nextMinersList = [newActive, ...userMiners];
    setUserMiners(nextMinersList);
    localStorage.setItem('noxara_user_miners', JSON.stringify(nextMinersList));

    // Ledger insert
    const purchaseTx: LedgerTransaction = {
      id: 'tx_pm_' + Date.now(),
      trx_id: 'BUY' + Date.now().toString().slice(-5),
      type: 'product_purchase',
      amount: pricePaid,
      balance_type: 'main',
      direction: 'out',
      reference_id: buyProduct.id.toString(),
      description: `Sewa Sasis Miner ${buyProduct.name} Kontrak ${timerDays} Hari`,
      created_at: new Date().toISOString(),
      status: 'approved'
    };

    const nextTxs = [purchaseTx, ...txList];
    setTxList(nextTxs);
    localStorage.setItem('noxara_transactions', JSON.stringify(nextTxs));

    setBuyProduct(null);
    setVoucherCode('');
    setVoucherApplied(null);
    
    alert(`Pembelian Sukses! Sasis ${buyProduct.name} telah aktif dan mulai menambang.`);
    setActiveTab('mining'); // Auto redirect to active miners list
  };

  // ACTIONS: Claim Miner session profit rewards
  const handleClaimProfit = (rigId: string) => {
    if (!user) return;
    const rig = userMiners.find(m => m.id === rigId);
    if (!rig || rig.mining_status !== 'claimable') return;

    const reward = rig.profit_per_day;
    const nextProfit = user.profit_balance + reward;
    const nextTotalProfit = user.total_profit + reward;
    const nextUser = {
      ...user,
      profit_balance: nextProfit,
      total_profit: nextTotalProfit
    };

    saveStateToStorage(nextUser);

    // Reset loop miner for rapid interactive test (restarts running 45 seconds countdown)
    const fakeMiningMs = 45000;
    const updatedMiners = userMiners.map(m => {
      if (m.id === rigId) {
        return {
          ...m,
          mining_status: 'running' as const,
          mining_started_at: new Date().toISOString(),
          mining_ends_at: new Date(Date.now() + fakeMiningMs).toISOString()
        };
      }
      return m;
    });

    setUserMiners(updatedMiners);
    localStorage.setItem('noxara_user_miners', JSON.stringify(updatedMiners));

    // Ledger insert
    const payTx: LedgerTransaction = {
      id: 'tx_pay_pr_' + Date.now(),
      trx_id: 'PRFT' + Date.now().toString().slice(-5),
      type: 'mining_profit',
      amount: reward,
      balance_type: 'profit',
      direction: 'in',
      reference_id: rigId,
      description: `Klaim gaji harian mesin sasis: ${rig.name}`,
      created_at: new Date().toISOString(),
      status: 'approved'
    };

    const nextTxs = [payTx, ...txList];
    setTxList(nextTxs);
    localStorage.setItem('noxara_transactions', JSON.stringify(nextTxs));

    alert(`Gaji Rp${reward.toLocaleString()} berhasil diproses masuk ke Saldo Profit!`);
  };

  // ACTIONS: Request Top Up (Spawn QRIS scanning invoice)
  const handleRequestTopup = () => {
    const amt = parseFloat(topupInputVal);
    if (isNaN(amt) || amt < 50000) {
      alert('Minimal isi ulang deposit adalah Rp50.000');
      return;
    }

    // Setup Cashify QRIS simulation variables
    const uniq = Math.floor(Math.random() * 900) + 100;
    const totalWithUniq = amt + uniq;
    
    // Simulate real QRIS payload string
    const simulatedQR = `00020101021126570011ID.CO.QRIS.WWW011893600010000000000002151b935c41bf4340758f5756b6cbfa2d075204531153033605405${totalWithUniq}5802ID5911NOXARA CORP6015JAKARTA UTARA61051412062070703A01`;
    
    setActiveTopupInvoice({
      id: 'iv_' + Date.now(),
      qrString: simulatedQR,
      qrisAmount: totalWithUniq,
      timeSecs: 300 // 5 minutes expiration
    });

    setTopupInputVal('');
  };

  // ACTIONS: Verify Cashify simulation Invoice status checks
  const handleVerifyQrisPayment = () => {
    if (!activeTopupInvoice || !user) return;

    // Simulated 80% change payments completed on Cek Status clicks
    const success = Math.random() < 0.85;
    if (success) {
      const topupOriginalAmt = activeTopupInvoice.qrisAmount - (activeTopupInvoice.qrisAmount % 1000); // Back-calculate original deposit sum
      
      const nextTopupAmt = user.total_topup + topupOriginalAmt;
      const nextMainBal = user.main_balance + activeTopupInvoice.qrisAmount;
      
      // Auto level upgradation evaluation based on total topups
      let nextVip = user.current_vip;
      if (nextTopupAmt >= 5000000) nextVip = 3;
      else if (nextTopupAmt >= 1500000) nextVip = 2;

      const nextUser = {
        ...user,
        main_balance: nextMainBal,
        total_topup: nextTopupAmt,
        current_vip: nextVip
      };

      saveStateToStorage(nextUser);

      // Add to Transaction list
      const depTx: LedgerTransaction = {
        id: activeTopupInvoice.id,
        trx_id: 'DP' + Date.now().toString().slice(-5),
        type: 'deposit',
        amount: activeTopupInvoice.qrisAmount,
        balance_type: 'main',
        direction: 'in',
        reference_id: null,
        description: 'Setoran Deposit QRIS Cashify Terkonfirmasi Sukses',
        created_at: new Date().toISOString(),
        status: 'approved'
      };

      const nextTxs = [depTx, ...txList];
      setTxList(nextTxs);
      localStorage.setItem('noxara_transactions', JSON.stringify(nextTxs));
      
      setActiveTopupInvoice(null);
      alert('Pembayaran Terbaca Sukses! Terima kasih, saldo masuk otomatis.');
    } else {
      alert('Sistem belum mendeteksi dana pembayaran Anda di rujukan bank. Silakan klik kembali dalam beberapa saat.');
    }
  };

  // ACTIONS: Request Withdraw
  const handleRequestWithdraw = () => {
    if (!user) return;
    const amt = parseFloat(withdrawInputVal);
    
    if (!user.bank_name || !user.account_number) {
      alert('Lengkapi dan tautkan bank Anda dahulu pada halaman Profil.');
      return;
    }

    if (!user.has_pin) {
      alert('Buat PIN Transaksi 6-digit keamanan Anda dahulu di Profil.');
      return;
    }

    if (isNaN(amt) || amt < 50000) {
      alert('Minimal penarikan dana adalah Rp50.000');
      return;
    }

    if (withdrawPinVal !== '123456' && withdrawPinVal.length !== 6) { // simulated pin check
      alert('Sandi PIN Transaksi Keuangan Salah.');
      return;
    }

    const availableToWithdraw = user.main_balance + user.profit_balance + user.commission_balance;
    if (availableToWithdraw < amt) {
      alert('Total saldo akun Anda tidak mencukupi untuk melakukan penarikan sebesar ini.');
      return;
    }

    // Subtract from user balances
    let remainingToDeduct = amt;
    let nextMain = user.main_balance;
    let nextProfit = user.profit_balance;
    let nextComm = user.commission_balance;

    if (nextProfit >= remainingToDeduct) {
      nextProfit -= remainingToDeduct;
      remainingToDeduct = 0;
    } else {
      remainingToDeduct -= nextProfit;
      nextProfit = 0;
    }

    if (remainingToDeduct > 0) {
      if (nextComm >= remainingToDeduct) {
        nextComm -= remainingToDeduct;
        remainingToDeduct = 0;
      } else {
        remainingToDeduct -= nextComm;
        nextComm = 0;
      }
    }

    if (remainingToDeduct > 0) {
      nextMain -= remainingToDeduct;
    }

    const nextUser = {
      ...user,
      main_balance: nextMain,
      profit_balance: nextProfit,
      commission_balance: nextComm,
      locked_balance: user.locked_balance + amt
    };

    saveStateToStorage(nextUser);

    // Ledger Record
    const wInvoice: LedgerTransaction = {
      id: 'tx_wd_rq_' + Date.now(),
      trx_id: 'WDR' + Date.now().toString().slice(-4),
      type: 'withdraw_request',
      amount: amt,
      balance_type: 'locked',
      direction: 'in',
      reference_id: null,
      description: `Pengajuan Tarik Dana Ke Bank [${user.bank_name}] No. [${user.account_number}]`,
      created_at: new Date().toISOString(),
      status: 'pending'
    };

    const nextTxs = [wInvoice, ...txList];
    setTxList(nextTxs);
    localStorage.setItem('noxara_transactions', JSON.stringify(nextTxs));

    setWithdrawInputVal('');
    setWithdrawPinVal('');
    alert('Permintaan penarikan dana terkirim sukses! Saat ini sedang dalam antrean tinjauan tim penilai.');
  };

  // PROFILE ACTIONS: Update Bank Profile
  const handleUpdateBankForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!bankFormPass) {
      alert('Masukkan kata sandi login untuk mengotorisasi perubahan data rekening.');
      return;
    }

    // Confirms bank mapping details
    const nextUser = {
      ...user,
      bank_name: bankFormName,
      account_number: bankFormNo,
      account_name: bankFormOwner
    };

    saveStateToStorage(nextUser);
    setBankFormPass('');
    alert('Informasi Rekening Bank penerima berhasil diupdate!');
  };

  // PROFILE ACTIONS: Update / Create PIN Codes
  const handlePINForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (pinNewValue.length !== 6 || isNaN(parseInt(pinNewValue))) {
      alert('PIN Keamanan wajib berbentuk 6 digit angka.');
      return;
    }

    if (pinNewValue !== pinConfirmValue) {
      alert('Sandi konfirmasi PIN baru tidak sesuai.');
      return;
    }

    if (!pinAuthPass) {
      alert('Verifikasi password login Anda untuk menyimpan perubahan PIN.');
      return;
    }

    const nextUser = {
      ...user,
      has_pin: true,
      pin_hash: 'simulated_hashed_' + pinNewValue
    };

    saveStateToStorage(nextUser);
    setPinNewValue('');
    setPinConfirmValue('');
    setPinOldValue('');
    setPinAuthPass('');
    setPinFormType('change');
    alert('Sandi PIN Transaksi Keuangan Anda sukses diperbarui hulu-hilir!');
  };

  // GAMES: Reward payout callbacks
  const handleGameRewardEarned = (amount: number, gameName: string) => {
    if (!user) return;
    
    const nextMain = user.main_balance + amount;
    const nextUser = {
      ...user,
      main_balance: nextMain
    };
    saveStateToStorage(nextUser);

    // Ledger
    const rewTx: LedgerTransaction = {
      id: 'tx_gm_rw_' + Date.now(),
      trx_id: 'GMR' + Date.now().toString().slice(-4),
      type: 'game_reward',
      amount: amount,
      balance_type: 'main',
      direction: 'in',
      reference_id: null,
      description: `Kemenangan Game Member Arena: ${gameName}`,
      created_at: new Date().toISOString(),
      status: 'approved'
    };

    const nextTxs = [rewTx, ...txList];
    setTxList(nextTxs);
    localStorage.setItem('noxara_transactions', JSON.stringify(nextTxs));

    alert(`Hebat! Kemenangan game member Anda mendapatkan tambahan saldo Rp${amount.toLocaleString()}!`);
  };

  // Check Maintenance Screen Mode
  if (settings.is_maintenance && !isAdminMode) {
    return (
      <div className="min-h-screen bg-[#EAF5F4] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-6 text-center max-w-sm w-full border border-teal-border shadow-xl">
          <Lock className="w-14 h-14 text-teal-primary mx-auto mb-3.5 animate-bounce" />
          <h2 className="font-display font-extrabold text-[#12302F] text-[19px]">Website Maintenance</h2>
          <p className="text-xs text-teal-text-muted mt-2.5 leading-relaxed">
            {settings.maintenance_message}
          </p>
          <div className="bg-teal-bg p-3.5 rounded-2xl border border-teal-border/40 my-4 text-left">
            <span className="text-[10px] text-teal-text-muted font-mono uppercase font-bold">Butuh Bantuan Segera?</span>
            <p className="text-xs text-[#12302F] mt-0.5">Layanan chat dukungan telegram & whatsapp penambang tetap online mendampingi Anda.</p>
          </div>
          <div className="flex flex-col gap-2.5">
            <a 
              href={settings.cs_whatsapp} 
              target="_blank" 
              rel="noreferrer"
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md transition-all"
            >
              <PhoneCall className="w-4 h-4 shrink-0" />
              <span>Hubungi CS WhatsApp</span>
            </a>
            <button 
              onClick={() => setIsAdminMode(true)}
              className="text-[10px] font-mono font-bold text-teal-primary/85 hover:text-teal-primary underline"
            >
              Developer Admin bypass
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Check Admin Sandbox Mode View
  if (isAdminMode) {
    return (
      <AdminPanel 
        onBack={() => setIsAdminMode(false)}
        usersList={usersList}
        setUsersList={setUsersList}
        txList={txList}
        setTxList={setTxList}
        products={products}
        setProducts={setProducts}
        settings={settings}
        setSettings={setSettings}
      />
    );
  }

  // Check Support Live Chat Screen View
  if (isLiveChatOpen) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-teal-bg flex flex-col border-x border-teal-border shadow-2xl relative">
        <LiveChat onBack={() => setIsLiveChatOpen(false)} />
      </div>
    );
  }

  // Check Member Mini Games Section View
  if (isGamesOpen && user) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-teal-bg flex flex-col border-x border-teal-border shadow-2xl relative">
        <GamesSection 
          userVip={user.current_vip}
          onRewardEarned={handleGameRewardEarned}
          onBack={() => setIsGamesOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#DFEEEB] py-0 md:py-8 font-sans transition-all">
      <div className="max-w-md mx-auto min-h-screen md:min-h-[820px] md:max-h-[860px] md:rounded-[36px] bg-[#EAF5F4] flex flex-col border-0 md:border-8 border-teal-primary/10 shadow-2xl relative overflow-hidden">
        
        {/* VIEW: LOGOUT / USER NOT LOGGED IN */}
        {!isLoggedIn ? (
          <div className="flex-1 flex flex-col justify-between p-6">
            
            {/* Upper Info */}
            <div className="text-center pt-8">
              <div className="w-16 h-16 bg-teal-primary text-white rounded-2xl mx-auto flex items-center justify-center shadow-lg transform rotate-6 hover:rotate-0 transition-transform">
                <Cpu className="w-8 h-8 text-teal-accent" />
              </div>
              <h1 className="font-display font-black text-2xl uppercase tracking-wider text-[#12302F] mt-3.5">NOXARA</h1>
              <p className="text-[10px] uppercase font-mono tracking-widest text-teal-primary/60 font-black">Teal Ocean Premium Mining</p>
            </div>

            {/* TAB: LOGIN FORM */}
            {authMode === 'login' ? (
              <form onSubmit={handleLogin} className="bg-teal-surface border border-teal-border/50 p-5 rounded-3xl space-y-4 shadow-sm">
                <div>
                  <h2 className="font-display font-bold text-base text-[#12302F]">Masuk Ke Akun</h2>
                  <p className="text-[10px] text-teal-text-muted leading-tight mt-0.5">Gunakan informasi pendaftaran terverifikasi Anda.</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-[9px] uppercase font-bold text-teal-text-muted font-mono tracking-wider">Username</label>
                    <input 
                      type="text" 
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. jaka_nox"
                      className="w-full bg-[#EAF5F4] border border-teal-border/40 rounded-xl px-3.5 py-3 text-xs text-[#12302F] placeholder:text-teal-text-muted/50 focus:outline-none focus:border-teal-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] uppercase font-bold text-teal-text-muted font-mono tracking-wider">Kata Sandi</label>
                    <input 
                      type="password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Kata Sandi akun Anda"
                      className="w-full bg-[#EAF5F4] border border-teal-border/40 rounded-xl px-3.5 py-3 text-xs text-[#12302F] placeholder:text-teal-text-muted/50 focus:outline-none focus:border-teal-primary"
                    />
                  </div>

                  {/* Anti bot Captcha */}
                  <div className="bg-teal-bg border border-teal-border/30 p-2.5 rounded-xl flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-[#12302F] animate-pulse">
                      Berapakah hasil: {captchaNum1} + {captchaNum2} = ?
                    </span>
                    <input 
                      type="number" 
                      value={captchaAnswer}
                      onChange={(e) => setCaptchaAnswer(e.target.value)}
                      className="w-16 text-center bg-white border border-teal-border rounded-lg text-xs py-1.5 focus:outline-none focus:border-teal-primary text-[#12302F]"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-teal-primary hover:bg-teal-primary/95 text-xs text-white uppercase font-bold tracking-wider py-3 px-4 rounded-xl shadow-md transition-all flex items-center justify-center space-x-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Masuk Aplikasi</span>
                </button>

                <div className="text-center">
                  <span className="text-[11px] text-teal-text-muted">Belum punya akun? </span>
                  <button 
                    type="button" 
                    onClick={() => { setAuthMode('register'); resetCaptcha(); }}
                    className="text-[11px] font-bold text-teal-primary/90 hover:underline"
                  >
                    Daftar Baru
                  </button>
                </div>
              </form>
            ) : (
              
              /* TAB: REGISTRATION FORM */
              <form onSubmit={handleRegister} className="bg-teal-surface border border-teal-border/50 p-5 rounded-3xl space-y-3.5 shadow-sm overflow-y-auto max-h-[380px] scrollbar-none">
                <div>
                  <h2 className="font-display font-bold text-base text-[#12302F]">Pendaftaran Anggota</h2>
                  <p className="text-[10px] text-teal-text-muted leading-tight mt-0.5">Dapatkan langsung saldo bonus selamat datang Rp10.000!</p>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label className="text-[9px] uppercase font-semibold text-teal-text-muted font-mono font-bold">Username baru</label>
                    <input 
                      type="text" 
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. jaka88"
                      className="w-full bg-[#EAF5F4] border border-teal-border/30 rounded-xl px-3 py-2 text-xs text-[#12302F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] uppercase font-semibold text-teal-text-muted font-mono font-bold">E-mail Aktif</label>
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. jaka@email.com"
                      className="w-full bg-[#EAF5F4] border border-teal-border/30 rounded-xl px-3 py-2 text-xs text-[#12302F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] uppercase font-semibold text-teal-text-muted font-mono font-bold">No WhatsApp / Telepon</label>
                    <input 
                      type="text" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 081299xxxx"
                      className="w-full bg-[#EAF5F4] border border-teal-border/30 rounded-xl px-3 py-2 text-xs text-[#12302F] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] uppercase font-semibold text-teal-text-muted font-mono font-bold">Kata Sandi</label>
                      <input 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 6 huruf"
                        className="w-full bg-[#EAF5F4] border border-teal-border/30 rounded-xl px-3 py-2 text-xs text-[#12302F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] uppercase font-semibold text-teal-text-muted font-mono font-bold">Ulang Sandi</label>
                      <input 
                        type="password" 
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Konfirmasi"
                        className="w-full bg-[#EAF5F4] border border-teal-border/30 rounded-xl px-3 py-2 text-xs text-[#12302F] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] uppercase font-semibold text-teal-text-muted font-mono font-bold">Kode Referral (Opsional)</label>
                    <input 
                      type="text" 
                      value={refInput}
                      onChange={(e) => setRefInput(e.target.value)}
                      placeholder="Kupon rujukan pengundang"
                      className="w-full bg-[#EAF5F4] border border-teal-border/30 rounded-xl px-3 py-2 text-xs text-[#12302F] focus:outline-none"
                    />
                  </div>

                  {/* Math Captcha Verification */}
                  <div className="bg-teal-bg p-2 rounded-xl flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-[#12302F]">
                      Hitung: {captchaNum1} + {captchaNum2} = ?
                    </span>
                    <input 
                      type="number" 
                      value={captchaAnswer}
                      onChange={(e) => setCaptchaAnswer(e.target.value)}
                      className="w-14 text-center bg-white border border-teal-border rounded text-xs py-1"
                    />
                  </div>

                  <label className="flex items-center space-x-2.5 cursor-pointer py-1">
                    <input 
                      type="checkbox" 
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="w-4 h-4 rounded text-teal-primary"
                    />
                    <span className="text-[10px] text-teal-text-muted leading-tight">
                      Saya bersedia menyetujui seluruh ketentuan layanan keuangan Penambangan di NOXARA.
                    </span>
                  </label>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-teal-primary text-xs text-white uppercase font-bold py-2.5 rounded-xl flex items-center justify-center space-x-1"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Daftar Sekarang</span>
                </button>

                <div className="text-center">
                  <span className="text-[11px] text-teal-text-muted">Sudah punya akun? </span>
                  <button 
                    type="button" 
                    onClick={() => { setAuthMode('login'); resetCaptcha(); }}
                    className="text-[11px] font-bold text-teal-primary hover:underline"
                  >
                    Masuk
                  </button>
                </div>
              </form>
            )}

            {/* Footer terms */}
            <div className="text-center pt-2">
              <span className="text-[9px] font-sans text-teal-text-muted">
                Dukungan Penuh Layanan cloud, aman, diaudit legalitas global.
              </span>
            </div>
            
          </div>
        ) : (
          
          /* VIEW MAIN DESKTOP SIMULATOR DASHBOARD */
          <>
            {/* Top Stat Bar */}
            <div className="bg-teal-primary text-white p-4 pb-5 shadow-md flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 bg-white/10 border border-white/10 rounded-xl flex items-center justify-center">
                  <User className="w-5.5 h-5.5 text-teal-accent" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-sm">{user?.username}</h3>
                  <div className="flex items-center space-x-1 text-[10px] text-teal-accent tracking-wider font-mono font-bold">
                    <Award className="w-3.5 h-3.5" />
                    <span>MEMBER VIP {user?.current_vip}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-2">
                <button 
                  onClick={() => setIsLiveChatOpen(true)}
                  className="p-2 bg-white/10 hover:bg-white/15 rounded-xl text-teal-accent border border-white/5"
                >
                  <MessageCircle className="w-4.5 h-4.5" />
                </button>
                <button 
                  onClick={() => setIsAdminMode(true)}
                  className="p-2 bg-white/10 hover:bg-white/15 rounded-xl text-amber-400 border border-white/5"
                  title="Open Admin simulation settings toolbar details"
                >
                  <Settings className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {/* Dynamic Pages Contents Container */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              
              {/* PAGE: HOME TAB SCREEN */}
              {activeTab === 'home' && (
                <div className="space-y-4">
                  {/* Banners Slider */}
                  <div className="bg-teal-surface border border-teal-border rounded-2xl p-4 flex items-center space-x-3.5 relative overflow-hidden shadow-inner">
                    <div className="flex-1">
                      <span className="text-[9px] bg-red-500 text-white font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">Mulai Menambang</span>
                      <h4 className="font-display font-black text-rose-955 text-base mt-1.5 leading-tight">Reward Cashback QRIS Cashify</h4>
                      <p className="text-xs text-teal-text-muted leading-snug mt-1">
                        Lakukan Topup perdana minimal Rp150.000 untuk otomatis naik VIP 2 & klaim modal bonus harian!
                      </p>
                    </div>
                    <Gift className="w-14 h-14 text-orange-500 shrink-0 select-none animate-pulse" />
                  </div>

                  {/* Wallet balances Board cards */}
                  <div className="bg-teal-surface border border-teal-border/80 rounded-3xl p-4 shadow-sm relative overflow-hidden">
                    <div className="grid grid-cols-2 gap-4 pb-3">
                      <div>
                        <span className="text-[10px] text-teal-text-muted font-mono uppercase font-bold">Saldo Utama (Rupiah)</span>
                        <h3 className="font-display font-black text-[#12302F] text-lg sm:text-xl mt-0.5">
                          Rp{user?.main_balance.toLocaleString()}
                        </h3>
                      </div>
                      <div>
                        <span className="text-[10px] text-teal-text-muted font-mono uppercase font-bold">Gaji Profit Miner</span>
                        <h3 className="font-display font-black text-emerald-600 text-lg sm:text-xl mt-0.5">
                          Rp{user?.profit_balance.toLocaleString()}
                        </h3>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-teal-text-muted border-t border-teal-border/40 pt-3">
                      <div>Komisi: Rp{user?.commission_balance.toLocaleString()}</div>
                      <div className="text-right">Terkunci: <span className="text-red-500">Rp{user?.locked_balance.toLocaleString()}</span></div>
                    </div>
                  </div>

                  {/* 8-Grid Menu Grid Shortcut Navigation buttons */}
                  <div className="grid grid-cols-4 gap-2">
                    <button 
                      onClick={() => { setWelcomePopup(true); }}
                      className="bg-teal-surface border border-teal-border/40 hover:border-teal-primary/30 p-2.5 rounded-2xl flex flex-col items-center justify-center transition"
                    >
                      <HelpCircle className="w-5 h-5 text-teal-primary" />
                      <span className="text-[9px] font-semibold text-teal-text mt-1">Panduan</span>
                    </button>
                    <button 
                      onClick={() => setIsGamesOpen(true)}
                      className="bg-teal-surface border border-teal-border/40 hover:border-teal-primary/30 p-2.5 rounded-2xl flex flex-col items-center justify-center transition"
                    >
                      <Gift className="w-5 h-5 text-amber-500" />
                      <span className="text-[9px] font-semibold text-teal-text mt-1">Mini Game</span>
                    </button>
                    <a 
                      href={settings.whatsapp_group_url}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-teal-surface border border-teal-border/40 hover:border-teal-primary/30 p-2.5 rounded-2xl flex flex-col items-center justify-center transition"
                    >
                      <MessageCircle className="w-5 h-5 text-emerald-500" />
                      <span className="text-[9px] font-semibold text-teal-text mt-1">Grup WA</span>
                    </a>
                    <button 
                      onClick={() => { setActiveTab('team'); }}
                      className="bg-teal-surface border border-teal-border/40 hover:border-teal-primary/30 p-2.5 rounded-2xl flex flex-col items-center justify-center transition"
                    >
                      <Users className="w-5 h-5 text-sky-500" />
                      <span className="text-[9px] font-semibold text-teal-text mt-1">Tim Rabat</span>
                    </button>
                  </div>

                  {/* PROMOTION STATS COMPONENT */}
                  <div className="bg-teal-surface border border-teal-border/50 p-4 rounded-2xl space-y-2">
                    <div className="flex items-center space-x-1.5 border-b border-teal-border/30 pb-1.5">
                      <Coins className="w-4 h-4 text-teal-primary-light" />
                      <span className="text-[10px] text-teal-primary font-mono uppercase font-bold tracking-wider">Statistik Ekologi Live</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-teal-bg/60 p-2 rounded-xl">
                        <span className="text-[8px] text-teal-text-muted uppercase">Penambang</span>
                        <p className="font-display font-extrabold text-[#12302F] text-xs mt-0.5">{promoStats.registered_users.toLocaleString()}</p>
                      </div>
                      <div className="bg-teal-bg/60 p-2 rounded-xl">
                        <span className="text-[8px] text-teal-text-muted uppercase">Pencairan</span>
                        <p className="font-display font-extrabold text-[#12302F] text-xs mt-0.5">Rp{(promoStats.total_withdraw_amount / 1000000).toFixed(0)}M+</p>
                      </div>
                      <div className="bg-teal-bg/60 p-2 rounded-xl">
                        <span className="text-[8px] text-teal-text-muted uppercase">Payouts</span>
                        <p className="font-display font-extrabold text-[#12302F] text-xs mt-0.5">{promoStats.successful_transactions.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>

                  {/* DEPOSIT ACTION: MANAGE TOP UP MODAL FORM */}
                  <div className="bg-teal-surface border border-teal-border rounded-2xl p-4 space-y-3 shadow-inner">
                    <div>
                      <h4 className="font-display font-bold text-sm text-[#12302F]">Isi Saldo QRIS Cashify</h4>
                      <p className="text-[10px] text-teal-text-muted mt-0.5">Proses deposit diproses instan 24 Jam.</p>
                    </div>

                    <div className="flex gap-2.5">
                      <input 
                        type="number"
                        value={topupInputVal}
                        onChange={(e) => setTopupInputVal(e.target.value)}
                        placeholder="Minimal Rp50.000"
                        className="flex-1 bg-teal-bg border border-teal-border rounded-xl px-3.5 py-2.5 text-xs text-[#12302F]"
                      />
                      <button 
                        onClick={handleRequestTopup}
                        className="bg-teal-primary text-[10px] font-extrabold uppercase tracking-wide text-white px-5 rounded-xl transition"
                      >
                        Buka Qr
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center mt-2.5">
                      {[50000, 150000, 500000].map((v) => (
                        <button 
                          key={v}
                          type="button"
                          onClick={() => setTopupInputVal(v.toString())}
                          className="text-[10px] py-1.5 rounded-lg border border-teal-border/40 text-teal-text font-mono hover:bg-teal-bg"
                        >
                          Rp{v.toLocaleString()}
                        </button>
                      ))}
                    </div>

                    {/* QR Code simulating invoice layout popup */}
                    {activeTopupInvoice && (
                      <div className="mt-4 p-4 border border-amber-300 bg-amber-50 rounded-2xl text-center space-y-3">
                        <span className="text-[10px] bg-red-500 text-white font-bold px-2 py-0.5 rounded-full uppercase">Kirim Sesuai Nominal Unik</span>
                        <h4 className="font-display font-black text-slate-800 text-sm">TOTAL: Rp{activeTopupInvoice.qrisAmount.toLocaleString()}</h4>
                        
                        {/* Fake SVG Qr representation */}
                        <div className="w-36 h-36 bg-white border border-slate-200 mx-auto flex items-center justify-center p-2 rounded">
                          <img 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(activeTopupInvoice.qrString)}`} 
                            alt="Cashify QRIS" 
                            className="w-full h-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        
                        <div className="text-[10px] text-slate-500 font-mono">
                          Countdown Kedaluwarsa: {Math.floor(activeTopupInvoice.timeSecs / 60)}m {activeTopupInvoice.timeSecs % 60}s
                        </div>

                        <div className="flex gap-2 pt-1">
                          <button 
                            onClick={handleVerifyQrisPayment}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold py-2 rounded-xl"
                          >
                            Saya Sudah Bayar (Cek Status)
                          </button>
                          <button 
                            onClick={() => setActiveTopupInvoice(null)}
                            className="bg-transparent hover:bg-red-100 text-red-600 text-[11px] px-3 font-semibold rounded-xl"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* PAGE: TEAM REBATE COMMISSION TAB SCREEN */}
              {activeTab === 'team' && (
                <div className="space-y-4">
                  <div className="bg-teal-surface border border-teal-border rounded-2xl p-4 text-center space-y-1.5">
                    <Award className="w-10 h-10 text-teal-primary mx-auto mb-1" />
                    <h3 className="font-display font-bold text-[#12302F] text-base">Rabat Rujukan Multi-level (3 Tingkat)</h3>
                    <p className="text-xs text-teal-text-muted leading-relaxed">
                      L1: 10% dari sewa produk | L2: 5% dari sewa produk | L3: 2% dari sewa produk. Tambahan 1% dari total gaji klaim bawahan Anda!
                    </p>
                  </div>

                  <div className="bg-teal-surface border border-teal-border/80 rounded-2xl p-3.5 space-y-3.5 shadow-sm">
                    <div>
                      <span className="text-[9px] text-teal-text-muted font-mono uppercase font-bold">Tautkan Rujukan Anda</span>
                      <div className="flex gap-2.5 mt-1">
                        <input 
                          type="text" 
                          readOnly 
                          value={`https://noxara.page/register?ref=${user?.referral_code}`}
                          className="flex-1 bg-teal-bg text-xs font-mono text-[#12302F] px-3.5 py-2.5 rounded-xl border border-teal-border focus:outline-none"
                        />
                        <button 
                          onClick={() => copyReferral(`https://noxara.page/register?ref=${user?.referral_code}`)}
                          className="p-2.5 bg-teal-primary hover:bg-teal-primary/95 text-white rounded-xl transition shadow"
                        >
                          <Copy className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Multi-Tier level listing mockup */}
                  <div className="bg-teal-surface border border-teal-border p-4 rounded-2xl space-y-3">
                    <h4 className="font-display font-bold text-teal-primary text-[13px] uppercase border-b border-teal-border/30 pb-2">Downline Afiliasi</h4>
                    <div className="space-y-2.5">
                      <div className="flex justify-between text-xs font-display p-2 bg-teal-bg/60 rounded-xl">
                        <span className="font-semibold text-teal-text">Lvl-1 (Bonus sewa 10%)</span>
                        <span className="font-mono text-[#12302F] font-extrabold">3 Penambang (Aktif)</span>
                      </div>
                      <div className="flex justify-between text-xs font-display p-2 bg-teal-bg/60 rounded-xl">
                        <span className="font-semibold text-teal-text">Lvl-2 (Bonus sewa 5%)</span>
                        <span className="font-mono text-[#12302F] font-extrabold">2 Penambang (Aktif)</span>
                      </div>
                      <div className="flex justify-between text-xs font-display p-2 bg-teal-bg/60 rounded-xl">
                        <span className="font-semibold text-teal-text">Lvl-3 (Bonus sewa 2%)</span>
                        <span className="font-mono text-[#12302F] font-extrabold">0 Penambang (Idle)</span>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* PAGE: PRODUCTS TAB SCREEN (SEWA MINING RIGS) */}
              {activeTab === 'products' && (
                <div className="space-y-4">
                  <div className="border-b border-teal-border pb-2 flex items-center justify-between">
                    <h3 className="font-display font-bold text-[#12302F] text-[15px]">Katalog Sasis Cloud Miner</h3>
                    <span className="text-[10px] text-teal-text-muted font-mono uppercase font-bold">Stok Update Real-Time</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5">
                    {products.map((p) => (
                      <div key={p.id} className="bg-teal-surface border border-teal-border rounded-3xl p-4 flex flex-col justify-between hover:scale-[1.01] transition-transform">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] bg-teal-primary-light/10 text-teal-primary px-2.5 py-0.5 rounded font-mono font-bold capitalize">
                              {p.category}
                            </span>
                            <span className="text-[11px] text-teal-text-muted font-mono">Stok: {p.stock} Unit</span>
                          </div>
                          
                          <h4 className="font-display font-black text-[#12302F] text-base mt-1.5 leading-snug">{p.name}</h4>
                          <p className="text-xs text-teal-text-muted mt-1 leading-snug">Gaji harian sasis ini dijamin lancar kontinyu.</p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 bg-teal-bg/60 p-3 rounded-2xl border border-teal-border/35 text-xs font-mono my-3.5">
                          <div className="text-teal-text">Gaji: <strong>Rp{p.profit_per_day.toLocaleString()}/hari</strong></div>
                          <div className="text-right text-teal-primary">ROI: <strong>{p.roi_percent}%</strong></div>
                          <div className="text-teal-text text-[10px]">Harga: <strong className="text-stone-900">Rp{p.price.toLocaleString()}</strong></div>
                          <div className="text-right text-teal-text text-[10px]">Masa Aktif: <strong>{p.duration_days} Hari</strong></div>
                        </div>

                        <button 
                          onClick={() => { setBuyProduct(p); setVoucherApplied(null); }}
                          className="w-full bg-teal-primary hover:bg-teal-primary/95 text-xs text-white uppercase font-bold py-2.5 rounded-xl text-center shadow-md shadow-teal-primary/10 transition"
                        >
                          Sewa Sekarang
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Checkout Contract Purchase details modal slider */}
                  {buyProduct && (
                    <div className="fixed inset-0 bg-black/60 flex items-end justify-center z-50 p-4">
                      <div className="bg-white rounded-t-3xl p-5 max-w-sm w-full space-y-4 border-t border-teal-border shadow-2xl animate-slide-up">
                        <div className="flex justify-between items-start border-b border-teal-border/30 pb-2">
                          <div>
                            <span className="text-[9px] bg-teal-primary/10 text-teal-primary px-2 py-0.5 rounded font-bold uppercase font-mono">Sewa Kontrak</span>
                            <h4 className="font-display font-bold text-stone-900 text-sm mt-1">{buyProduct.name}</h4>
                          </div>
                          <button 
                            onClick={() => { setBuyProduct(null); setVoucherCode(''); setVoucherApplied(null); }}
                            className="p-1 hover:bg-slate-100 rounded text-slate-400"
                          >
                            ✖
                          </button>
                        </div>

                        {/* Coupon voucher coupon reduction form inside Checkout */}
                        <div>
                          <label className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Kupon Promosi Diskon</label>
                          <div className="flex gap-2 mt-1">
                            <input 
                              type="text" 
                              value={voucherCode}
                              onChange={(e) => setVoucherCode(e.target.value)}
                              placeholder="Masukkan e.g. DISKON30 atau DISKON10"
                              className="flex-1 bg-slate-50 border border-slate-200 text-xs px-3 rounded-xl focus:outline-none focus:border-teal-primary"
                            />
                            <button 
                              onClick={handleApplyVoucher}
                              className="bg-slate-800 text-white text-[10px] tracking-wide font-bold uppercase px-3 rounded-xl hover:bg-black transition"
                            >
                              Gunakan
                            </button>
                          </div>
                        </div>

                        {/* Calculation summary ledger previews */}
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5 text-xs font-mono">
                          <div className="flex justify-between text-slate-500">
                            <span>Harga Sewa:</span>
                            <span>Rp{buyProduct.price.toLocaleString()}</span>
                          </div>
                          {voucherApplied && (
                            <div className="flex justify-between text-rose-500">
                              <span>Diskon kupon:</span>
                              <span>-Rp{voucherApplied.discount.toLocaleString()}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-[#12302F] font-bold border-t border-slate-200/80 pt-1.5 mt-1">
                            <span>Total Tagihan:</span>
                            <span>Rp{Math.max(0, buyProduct.price - (voucherApplied ? voucherApplied.discount : 0)).toLocaleString()}</span>
                          </div>
                        </div>

                        <button 
                          onClick={handleBuyCheckout}
                          className="w-full bg-teal-primary text-xs text-white uppercase font-bold py-3 rounded-xl text-center shadow-md transition"
                        >
                          Lanjutkan & Sewa
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* PAGE: MINING WORKSPACE (RUNNING MACHINES TIMER ACTION CORES) */}
              {activeTab === 'mining' && (
                <div className="space-y-4">
                  <div className="bg-teal-surface border border-teal-border rounded-2xl p-4 text-center">
                    <Cpu className="w-10 h-10 text-teal-primary mx-auto mb-1 rounded-xl animate-pulse" />
                    <h3 className="font-display font-semibold text-[#12302F] text-sm sm:text-base">Pusat Tambang Cloud (Mining Rig)</h3>
                    <p className="text-xs text-teal-text-muted mt-1 leading-snug">
                      Setiap mesin otomatis menaikkan profit tiap detik. Durasi siklus hitung mundur 45 Detik untuk simulasi cepat gajian!
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    {userMiners.length === 0 ? (
                      <p className="text-center py-10 text-teal-text-muted text-xs font-semibold">Anda belum memiliki Mesin Sasis penambang yang menyala.</p>
                    ) : (
                      userMiners.map((rig) => {
                        const countdownSecs = rig.mining_ends_at 
                          ? Math.max(0, Math.ceil((new Date(rig.mining_ends_at).getTime() - Date.now()) / 1000)) 
                          : 0;

                        return (
                          <div key={rig.id} className="bg-teal-surface border border-teal-border rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] bg-teal-primary/10 text-teal-primary px-2.5 py-0.5 rounded font-mono font-bold">
                                RIG ID: {rig.id.slice(-6).toUpperCase()}
                              </span>
                              
                              <span className={`text-[10px] px-2.5 py-0.5 rounded font-bold uppercase ${
                                rig.mining_status === 'running' ? 'bg-amber-100 text-amber-700 animate-pulse' :
                                rig.mining_status === 'claimable' ? 'bg-emerald-100 text-emerald-700 animate-bounce' : 'bg-slate-100 text-slate-500'
                              }`}>
                                {rig.mining_status}
                              </span>
                            </div>

                            <h4 className="font-display font-bold text-[#12302F] text-sm mt-1">{rig.name}</h4>

                            <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-teal-bg p-2.5 rounded-xl border border-teal-border/30">
                              <div className="text-teal-text-muted">Gaji Siklus:</div>
                              <div className="text-right text-[#12302F] font-bold">Rp{rig.profit_per_day.toLocaleString()}</div>
                              <div className="text-teal-text-muted">Status:</div>
                              <div className="text-right text-emerald-600 font-bold capitalize">{rig.mining_status}</div>
                            </div>

                            <div className="border-t border-teal-border/30 pt-1 flex items-center justify-between text-xs">
                              <span className="text-[10px] text-teal-text-muted font-mono">
                                Timer Gaji: <strong className="text-[#12302F]">{countdownSecs} Detik</strong>
                              </span>
                              
                              {rig.mining_status === 'claimable' ? (
                                <button 
                                  onClick={() => handleClaimProfit(rig.id)}
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] tracking-wider uppercase px-4 py-1.5 rounded-lg ml-auto shadow active:scale-95"
                                >
                                  Klaim Gaji
                                </button>
                              ) : (
                                <button 
                                  disabled 
                                  className="bg-teal-border/40 text-teal-text-muted text-[10px] px-4 py-1.5 rounded-lg cursor-not-allowed uppercase font-semibold"
                                >
                                  Tunggu...
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                </div>
              )}

              {/* PAGE: LEDGER LOGS SHEET */}
              {activeTab === 'ledger' && (
                <div className="space-y-4">
                  <div className="border-b border-teal-border pb-2">
                    <h3 className="font-display font-bold text-[#12302F] text-[15px]">Audit Buku Kas Ledger (Keuangan)</h3>
                    <p className="text-[10px] text-teal-text-muted mt-0.5">Seluruh mutasi mutlak dilacak ganda demi integritas.</p>
                  </div>

                  {/* Filter keys */}
                  <div className="flex gap-1.5 select-none overflow-x-auto pb-1">
                    {['all', 'deposit', 'product_purchase', 'mining_profit', 'withdraw_request'].map((key) => (
                      <button 
                        key={key}
                        onClick={() => setLedgerFilter(key)}
                        className={`text-[9px] font-bold uppercase px-3 py-1.5 rounded-lg transition-all ${
                          ledgerFilter === key ? 'bg-teal-primary text-white' : 'bg-teal-surface text-teal-text'
                        }`}
                      >
                        {key === 'all' ? 'SEMUA' : key.slice(0, 15).replace('_', ' ')}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2.5">
                    {txList
                      .filter(tx => ledgerFilter === 'all' || tx.type === ledgerFilter)
                      .map((tx) => {
                        const isPlus = tx.direction === 'in';
                        return (
                          <div key={tx.id} className="bg-teal-surface border border-teal-border/40 p-3 rounded-2xl text-xs space-y-1 shadow-sm">
                            <div className="flex justify-between items-center text-[10px] text-teal-text-muted border-b border-teal-border/20 pb-1 font-mono">
                              <span>Trx Code: {tx.trx_id}</span>
                              <span>{new Date(tx.created_at).toLocaleDateString()}</span>
                            </div>

                            <div className="flex justify-between items-start pt-1 font-sans">
                              <div>
                                <p className="font-semibold text-[#12302F] leading-snug">{tx.description}</p>
                                <span className="text-[10px] text-teal-text-muted mt-0.5 capitalize font-mono">
                                  Akun: {tx.balance_type} | Mode: {tx.type}
                                </span>
                              </div>
                              
                              <strong className={`font-mono font-bold text-xs shrink-0 ${isPlus ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {isPlus ? '+' : '-'}Rp{tx.amount.toLocaleString()}
                              </strong>
                            </div>
                          </div>
                        );
                      })}
                  </div>

                </div>
              )}

              {/* PAGE: PROFILE & BANK CONFIGS TAB */}
              {activeTab === 'profile' && (
                <div className="space-y-4">
                  {/* Account detail overview */}
                  <div className="bg-teal-surface border border-teal-border rounded-3xl p-4 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] uppercase font-mono font-bold text-teal-text-muted">Username terhubung</span>
                      <h4 className="font-display font-black text-[#12302F] text-base">{user?.username}</h4>
                      <p className="text-[10px] text-teal-text-muted mt-0.5 font-mono">E: {user?.email} | H: {user?.referral_code}</p>
                    </div>

                    <button 
                      onClick={handleLogout}
                      className="bg-red-200 text-red-700 text-[10px] font-extrabold uppercase px-3.5 py-1.5 rounded-xl hover:bg-red-300 transition"
                    >
                      Keluar
                    </button>
                  </div>

                  {/* WITHDRAW CONTAINER LOGIC */}
                  <div className="bg-teal-surface border border-teal-border p-4 rounded-3xl space-y-3.5">
                    <div>
                      <h4 className="font-display font-bold text-[#12302F] text-sm">Pencairan Saldo (Withdrawal)</h4>
                      <p className="text-[10px] text-teal-text-muted leading-tight mt-0.5">Diproses langsung ke rekening bank terikat Anda.</p>
                    </div>

                    <div className="space-y-2.5">
                      <div>
                        <label className="text-[9px] font-mono text-teal-text-muted uppercase font-bold">Nominal Penarikan (Rp)</label>
                        <input 
                          type="number"
                          value={withdrawInputVal}
                          onChange={(e) => setWithdrawInputVal(e.target.value)}
                          placeholder="Minimal Rp50.000"
                          className="w-full bg-teal-bg border border-teal-border rounded-xl px-3 py-2 text-xs text-[#12302F] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono text-teal-text-muted uppercase font-bold">PIN Transaksi Keamanan</label>
                        <input 
                          type="password"
                          value={withdrawPinVal}
                          maxLength={6}
                          onChange={(e) => setWithdrawPinVal(e.target.value)}
                          placeholder="Sandi PIN Transaksi (Gunakan default: 123456)"
                          className="w-full bg-teal-bg border border-teal-border rounded-xl px-3 py-2 text-xs text-[#12302F] focus:outline-none"
                        />
                      </div>
                    </div>

                    <button 
                      onClick={handleRequestWithdraw}
                      className="w-full bg-teal-primary hover:bg-teal-primary/95 text-xs text-white uppercase font-bold py-2.5 rounded-xl"
                    >
                      Tarik Dana Sekarang
                    </button>
                  </div>

                  {/* FORM 1: CONFIGURE LINKED BANK PROFILE */}
                  <form onSubmit={handleUpdateBankForm} className="bg-teal-surface border border-teal-border/60 p-4 rounded-3xl space-y-3">
                    <h4 className="font-display font-bold text-teal-primary text-xs uppercase border-b border-teal-border/30 pb-1.5">Kaitkan Rekening Penerima</h4>
                    
                    <div className="space-y-2.5">
                      <div>
                        <label className="text-[9px] text-teal-text-muted uppercase font-mono font-bold">Bank Penerima (BCA/BNI/Mandiri)</label>
                        <input 
                          type="text" 
                          value={bankFormName}
                          onChange={(e) => setBankFormName(e.target.value)}
                          placeholder="e.g. BCA"
                          className="w-full bg-teal-bg text-xs border border-teal-border rounded-xl px-3 py-2 text-stone-900 focus:outline-none"
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] text-teal-text-muted uppercase font-mono font-bold">No Rekening</label>
                          <input 
                            type="text" 
                            value={bankFormNo}
                            onChange={(e) => setBankFormNo(e.target.value)}
                            placeholder="e.g. 8020xxxxxxxx"
                            className="w-full bg-teal-bg text-xs border border-teal-border rounded-xl px-3 py-2 text-stone-900 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-teal-text-muted uppercase font-mono font-bold">Nama Pemilik</label>
                          <input 
                            type="text" 
                            value={bankFormOwner}
                            onChange={(e) => setBankFormOwner(e.target.value)}
                            placeholder="Sesuai Buku Tabungan"
                            className="w-full bg-teal-bg text-xs border border-teal-border rounded-xl px-3 py-2 text-stone-900 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[9px] text-teal-text-muted uppercase font-mono font-bold">Sandi Otentikasi Akun</label>
                        <input 
                          type="password" 
                          value={bankFormPass}
                          onChange={(e) => setBankFormPass(e.target.value)}
                          placeholder="Password Login kamu"
                          className="w-full bg-teal-bg text-xs border border-teal-border rounded-xl px-3 py-2 text-stone-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-teal-primary text-[10px] tracking-wide text-white uppercase font-bold py-2 rounded-xl"
                    >
                      Perbarui Data Perbankan
                    </button>
                  </form>

                  {/* FORM 2: MANAGE SECURE TRANS PIN FORM */}
                  <form onSubmit={handlePINForm} className="bg-teal-surface border border-teal-border/60 p-4 rounded-3xl space-y-3">
                    <h4 className="font-display font-bold text-teal-primary text-xs uppercase border-b border-teal-border/30 pb-1.5">PIN Transaksi Penarikan</h4>
                    
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] text-teal-text-muted uppercase font-mono font-bold">PIN Baru (6 Digit)</label>
                          <input 
                            type="password" 
                            maxLength={6}
                            value={pinNewValue}
                            onChange={(e) => setPinNewValue(e.target.value)}
                            placeholder="e.g. 123456"
                            className="w-full bg-teal-bg text-xs border border-teal-border rounded-xl px-3 py-2 text-[#12302F] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-teal-text-muted uppercase font-mono font-bold">Ulang PIN Baru</label>
                          <input 
                            type="password" 
                            maxLength={6}
                            value={pinConfirmValue}
                            onChange={(e) => setPinConfirmValue(e.target.value)}
                            placeholder="Konfirmasi PIN"
                            className="w-full bg-teal-bg text-xs border border-teal-border rounded-xl px-3 py-2 text-[#12302F] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[9px] text-teal-text-muted uppercase font-mono font-bold">Password Login</label>
                        <input 
                          type="password" 
                          value={pinAuthPass}
                          onChange={(e) => setPinAuthPass(e.target.value)}
                          placeholder="Password Akun"
                          className="w-full bg-teal-bg text-xs border border-teal-border rounded-xl px-3 py-2 text-[#12302F] focus:outline-none"
                        />
                      </div>
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-teal-primary text-[10px] tracking-wide text-white uppercase font-bold py-2 rounded-xl"
                    >
                      {pinFormType === 'create' ? 'Buat PIN Transaksi' : 'Ganti PIN Transaksi'}
                    </button>
                  </form>

                </div>
              )}

            </div>

            {/* Bottom 6 NAVIGATION TABS rail control */}
            <div className="bg-teal-surface border-t border-teal-border/70 py-2.5 px-1 grid grid-cols-6 text-center select-none shrink-0 z-20">
              <button 
                onClick={() => setActiveTab('home')}
                className={`flex flex-col items-center justify-center ${activeTab === 'home' ? 'text-teal-primary font-bold' : 'text-teal-text-muted/65'}`}
              >
                <Home className="w-[19px] h-[19px]" />
                <span className="text-[8px] mt-1 tracking-tight">Beranda</span>
              </button>
              
              <button 
                onClick={() => setActiveTab('team')}
                className={`flex flex-col items-center justify-center ${activeTab === 'team' ? 'text-teal-primary font-bold' : 'text-teal-text-muted/65'}`}
              >
                <Users className="w-[19px] h-[19px]" />
                <span className="text-[8px] mt-1 tracking-tight">Afiliasi</span>
              </button>
              
              <button 
                onClick={() => { setActiveTab('products'); }}
                className={`flex flex-col items-center justify-center ${activeTab === 'products' ? 'text-teal-primary font-bold' : 'text-teal-text-muted/65'}`}
              >
                <Layers className="w-[19px] h-[19px]" />
                <span className="text-[8px] mt-1 tracking-tight">Produk</span>
              </button>
              
              <button 
                onClick={() => { setActiveTab('mining'); }}
                className={`flex flex-col items-center justify-center ${activeTab === 'mining' ? 'text-teal-primary font-bold' : 'text-teal-text-muted/65'}`}
              >
                <Cpu className="w-[19px] h-[19px]" />
                <span className="text-[8px] mt-1 tracking-tight">Mini Rig</span>
              </button>

              <button 
                onClick={() => { setActiveTab('ledger'); }}
                className={`flex flex-col items-center justify-center ${activeTab === 'ledger' ? 'text-teal-primary font-bold' : 'text-teal-text-muted/65'}`}
              >
                <FileSpreadsheet className="w-[19px] h-[19px]" />
                <span className="text-[8px] mt-1 tracking-tight">Kas Ledger</span>
              </button>

              <button 
                onClick={() => { setActiveTab('profile'); }}
                className={`flex flex-col items-center justify-center ${activeTab === 'profile' ? 'text-teal-primary font-bold' : 'text-teal-text-muted/65'}`}
              >
                <User className="w-[19px] h-[19px]" />
                <span className="text-[8px] mt-1 tracking-tight">Profil</span>
              </button>
            </div>

            {/* FLOATING WHATSAPP & WELCOME ADVISORY popup overlays */}
            {welcomePopup && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-5 z-40 select-none animate-fade-in">
                <div className="bg-[#EAF5F4] border-2 border-teal-primary/45 rounded-3xl p-5 text-center max-w-sm w-full space-y-3 shadow-2xl relative">
                  <HeartHandshake className="w-12 h-12 text-teal-primary mx-auto mb-1 animate-pulse" />
                  <h3 className="font-display font-black text-[#12302F] text-base">Sistem Mining Resmi NOXARA</h3>
                  <p className="text-xs text-teal-text-muted leading-relaxed">
                    Selamat datang di simulator kran gajian sasis asic miner. Tingkatkan aset dan sewa sasis gajian di sini. Gunakan sandi standard PIN penarikan Anda: <strong className="text-amber-700 font-mono">123456</strong>!
                  </p>
                  
                  <div className="bg-teal-surface border border-teal-border/40 p-2 text-left rounded-xl">
                    <span className="text-[9px] font-mono text-teal-primary uppercase font-bold">Ketentuan Server:</span>
                    <p className="text-[10px] text-[#12302F] mt-0.5">Penarikan diproses maks 1 jam. Gunakan kode bantuan kupon DISKON30 untuk potongan harga sewa pertama sasis sasis.</p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <a 
                      href={settings.whatsapp_group_url}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow"
                    >
                      <PhoneCall className="w-4 h-4" />
                      <span>Gabung Komunitas WhatsApp</span>
                    </a>
                    
                    <button 
                      onClick={() => setWelcomePopup(false)}
                      className="bg-teal-primary text-[#EAF5F4] text-xs font-bold py-2 rounded-xl"
                    >
                      Saya Mengerti
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}
