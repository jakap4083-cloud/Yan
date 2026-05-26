// Global TypeScript declarations and Interfaces for NOXARA React simulator

export interface UserAccount {
  id: number;
  username: string;
  email: string;
  phone: string;
  main_balance: number;
  bonus_balance: number;
  profit_balance: number;
  commission_balance: number;
  locked_balance: number;
  total_profit: number;
  total_topup: number;
  current_vip: number;
  referral_code: string;
  referred_by: string | null;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
  has_pin: boolean;
  pin_hash: string | null;
  status: 'active' | 'blocked' | 'frozen';
  created_at: string;
}

export interface ProductMiner {
  id: number;
  name: string;
  category: 'biasa' | 'medium' | 'high';
  price: number;
  stock: number;
  profit_per_day: number;
  duration_days: number;
  total_earnings: number;
  roi_percent: number;
}

export interface UserActiveMiner {
  id: string; // Unique simulation key
  product_id: number;
  name: string;
  purchased_price: number;
  profit_per_day: number;
  purchased_at: string;
  active_until: string;
  status: 'active' | 'expired';
  
  // Mining active status details
  mining_status: 'idle' | 'running' | 'claimable' | 'completed';
  mining_started_at: string | null;
  mining_ends_at: string | null;
  profit_processed: boolean;
}

export interface LedgerTransaction {
  id: string;
  trx_id: string;
  type: 'deposit' | 'withdraw_request' | 'withdraw_approved' | 'withdraw_rejected' | 'product_purchase' | 'mining_profit' | 'referral_commission_topup' | 'referral_commission_product' | 'game_reward' | 'daily_bonus' | 'voucher_claim';
  amount: number;
  balance_type: 'main' | 'bonus' | 'profit' | 'commission' | 'locked';
  direction: 'in' | 'out';
  reference_id: string | null;
  description: string;
  created_at: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
}

export interface ReferralStat {
  level_1_count: number;
  level_2_count: number;
  level_3_count: number;
  level_1_active: number;
  level_2_active: number;
  level_3_active: number;
  total_earnings: number;
  today_earnings: number;
}

export interface AffiliateBawahan {
  id: number;
  username: string;
  phone: string;
  level: 1 | 2 | 3;
  status: 'ON' | 'OFF'; // ON if ever topup, OFF if not
  created_at: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'admin';
  message: string;
  file_url?: string;
  file_type?: string;
  created_at: string;
}

export interface AppPromoCounter {
  registered_users: number;
  total_topup_amount: number;
  total_withdraw_amount: number;
  successful_transactions: number;
  active_users_today: number;
}

export interface VIPLevelConfig {
  level: number;
  name: string;
  min_topup: number;
  min_withdraw: number;
  admin_fee_percent: number;
  access_voucher: boolean;
  access_game: boolean;
}

export interface VoucherConfig {
  id: number;
  code: string;
  type: 'topup_bonus' | 'product_discount' | 'balance_claim';
  vip_level_req: number;
  value: number; // Percentage or fixed currency mapping
  is_percent: boolean;
  min_transaction: number;
  max_discount: number;
  quota: number;
  used_count: number;
  user_limit: number;
  is_active: boolean;
  start_date: string;
  end_date: string;
}

export interface SiteSettings {
  whatsapp_group_url: string;
  cs_whatsapp: string;
  is_maintenance: boolean;
  maintenance_message: string;
  register_cashback_enabled: boolean;
  register_cashback_amount: number;
  cashify_qris_id: string;
  cashify_license_key: string;
}
