import React, { useState, useEffect } from 'react';
import { 
  Settings, Users, CreditCard, ShieldAlert, CheckCircle, XCircle, 
  MessageSquare, Save, AppWindow, RefreshCw, Layers, Award, Tag, Eye 
} from 'lucide-react';
import { 
  UserAccount, LedgerTransaction, ProductMiner, VoucherConfig, SiteSettings, ChatMessage, AppPromoCounter 
} from '../types';

interface AdminPanelProps {
  onBack: () => void;
  usersList: UserAccount[];
  setUsersList: React.Dispatch<React.SetStateAction<UserAccount[]>>;
  txList: LedgerTransaction[];
  setTxList: React.Dispatch<React.SetStateAction<LedgerTransaction[]>>;
  products: ProductMiner[];
  setProducts: React.Dispatch<React.SetStateAction<ProductMiner[]>>;
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

export default function AdminPanel({
  onBack,
  usersList,
  setUsersList,
  txList,
  setTxList,
  products,
  setProducts,
  settings,
  setSettings
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'settings' | 'users' | 'withdrawals' | 'products' | 'chat'>('settings');
  
  // Local site settings
  const [csWhatsapp, setCsWhatsapp] = useState(settings.cs_whatsapp);
  const [waGroup, setWaGroup] = useState(settings.whatsapp_group_url);
  const [maintenance, setMaintenance] = useState(settings.is_maintenance);
  const [maintenanceMsg, setMaintenanceMsg] = useState(settings.maintenance_message);
  
  // Promo counters State variable
  const [promoCounters, setPromoCounters] = useState<AppPromoCounter>({
    registered_users: 14820,
    total_topup_amount: 1420500000,
    total_withdraw_amount: 856400000,
    successful_transactions: 24890,
    active_users_today: 3120
  });

  // Admin chat replies
  const [unreadCount, setUnreadCount] = useState(0);
  const [chats, setChats] = useState<ChatMessage[]>([]);
  const [replyInput, setReplyInput] = useState('');

  useEffect(() => {
    // Load promo counters from local
    const savedStats = localStorage.getItem('noxara_promo_stats');
    if (savedStats) {
      setPromoCounters(JSON.parse(savedStats));
    }
    
    // Load chats for replying
    const savedChats = localStorage.getItem('noxara_chat_msgs');
    if (savedChats) {
      setChats(JSON.parse(savedChats));
    }
  }, []);

  const handleSaveSettings = () => {
    const updated: SiteSettings = {
      ...settings,
      cs_whatsapp: csWhatsapp,
      whatsapp_group_url: waGroup,
      is_maintenance: maintenance,
      maintenance_message: maintenanceMsg
    };
    setSettings(updated);
    localStorage.setItem('noxara_site_settings', JSON.stringify(updated));
    alert('Konfigurasi Pengaturan Website berhasil diperbarui!');
  };

  const handleSaveStats = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('noxara_promo_stats', JSON.stringify(promoCounters));
    alert('Statistik Counter Promosi berhasil diperbarui!');
  };

  // Manage individual User account blocking state
  const handleToggleUserStatus = (userId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'blocked' ? 'active' : 'blocked';
    const updatedUsers = usersList.map(u => u.id === userId ? { ...u, status: nextStatus as any } : u);
    setUsersList(updatedUsers);
    localStorage.setItem('noxara_users', JSON.stringify(updatedUsers));
    alert(`Status Pengguna ID ${userId} sukses diubah ke: ${nextStatus.toUpperCase()}`);
  };

  // Adjust balance values
  const handleAdjustBalance = (userId: number, balanceCol: 'main_balance' | 'bonus_balance', amtString: string) => {
    const amount = parseFloat(amtString);
    if (isNaN(amount)) {
      alert('Masukkan nominal angka yang valid.');
      return;
    }

    const updatedUsers = usersList.map(u => {
      if (u.id === userId) {
        return {
          ...u,
          [balanceCol]: Math.max(0, u[balanceCol] + amount)
        };
      }
      return u;
    });
    setUsersList(updatedUsers);
    localStorage.setItem('noxara_users', JSON.stringify(updatedUsers));
    
    // Add ledger statement
    const newTx: LedgerTransaction = {
      id: 'tx_adj_' + Date.now(),
      trx_id: 'ADJ' + Date.now().toString().slice(-6),
      type: amount > 0 ? 'deposit' : 'withdraw_rejected',
      amount: Math.abs(amount),
      balance_type: balanceCol === 'main_balance' ? 'main' : 'bonus',
      direction: amount > 0 ? 'in' : 'out',
      reference_id: null,
      description: `Adjustment Keuangan oleh Administrator (${amount > 0 ? 'Penambahan' : 'Pengurangan'})`,
      created_at: new Date().toISOString(),
      status: 'approved'
    };
    
    const nextTxs = [newTx, ...txList];
    setTxList(nextTxs);
    localStorage.setItem('noxara_transactions', JSON.stringify(nextTxs));
    
    alert(`Selesai memproses adjustment saldo ${balanceCol} sebesar Rp${Math.abs(amount)}`);
  };

  // Approve withdrawal pending requests
  const handleApproveWithdrawal = (txId: string) => {
    const updatedTxs = txList.map(tx => {
      if (tx.id === txId) {
        return { ...tx, status: 'approved' as any };
      }
      return tx;
    });
    setTxList(updatedTxs);
    localStorage.setItem('noxara_transactions', JSON.stringify(updatedTxs));

    // Deduct locked balance of the user account
    const originTx = txList.find(t => t.id === txId);
    if (originTx) {
      const updatedUsers = usersList.map(u => {
        if (u.id === originTx.amount) { // simulated mapping mapping User Id
          return {
            ...u,
            locked_balance: Math.max(0, u.locked_balance - originTx.amount)
          };
        }
        return u;
      });
      setUsersList(updatedUsers);
      localStorage.setItem('noxara_users', JSON.stringify(updatedUsers));
    }

    alert('Penarikan dana Sukses Disetujui (Approved)! Dana akan dikirim ke bank tujuan.');
  };

  const handleRejectWithdrawal = (txId: string) => {
    const updatedTxs = txList.map(tx => {
      if (tx.id === txId) {
        return { ...tx, status: 'rejected' as any };
      }
      return tx;
    });
    setTxList(updatedTxs);
    localStorage.setItem('noxara_transactions', JSON.stringify(updatedTxs));

    // Return locked balance to main balance
    const targetTx = txList.find(t => t.id === txId);
    if (targetTx) {
      const updatedUsers = usersList.map(u => {
        if (u.id === 1) { // mapping default user
          return {
            ...u,
            locked_balance: Math.max(0, u.locked_balance - targetTx.amount),
            main_balance: u.main_balance + targetTx.amount
          };
        }
        return u;
      });
      setUsersList(updatedUsers);
      localStorage.setItem('noxara_users', JSON.stringify(updatedUsers));
    }

    alert('Penarikan dana Ditolak (Rejected). Saldo Utama dikembalikan ke wallet user.');
  };

  // Adjust Product Price & Stock limits
  const handleUpdateProduct = (id: number, priceStr: string, stockStr: string) => {
    const price = parseFloat(priceStr);
    const stock = parseInt(stockStr);
    
    if (isNaN(price) || isNaN(stock)) {
      alert('Masukkan parameter numerik yang valid.');
      return;
    }

    const updated = products.map(p => p.id === id ? { ...p, price, stock } : p);
    setProducts(updated);
    localStorage.setItem('noxara_products', JSON.stringify(updated));
    alert('Produk Miner berhasil diupdate otomatis!');
  };

  // Chat message support handler reply
  const handleAdminReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyInput.trim()) return;

    const newReply: ChatMessage = {
      id: 'adm_rep_' + Date.now(),
      sender: 'admin',
      message: replyInput.trim(),
      created_at: new Date().toISOString()
    };

    const nextChats = [...chats, newReply];
    setChats(nextChats);
    localStorage.setItem('noxara_chat_msgs', JSON.stringify(nextChats));
    setReplyInput('');
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 font-sans">
      {/* Header Panel */}
      <div className="bg-slate-800 border-b border-slate-700 px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-2">
          <Settings className="w-5 h-5 text-teal-accent animate-spin" />
          <h2 className="font-display font-black tracking-wider text-sm uppercase text-white">Noxara Admin Panel Simulation</h2>
        </div>
        <button 
          onClick={onBack}
          className="bg-teal-primary hover:bg-teal-primary/95 text-xs text-white px-3 py-1.5 rounded-lg font-bold"
        >
          Exit Admin
        </button>
      </div>

      {/* Admin Tab buttons */}
      <div className="bg-slate-850 px-2.5 py-2 flex space-x-1 border-b border-slate-800 overflow-x-auto select-none shrink-0 scrollbar-none">
        <button 
          onClick={() => setActiveTab('settings')}
          className={`px-3 py-2 text-xs rounded-xl font-semibold transition-all flex items-center space-x-1 ${
            activeTab === 'settings' ? 'bg-teal-primary text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <AppWindow className="w-3.5 h-3.5" />
          <span>General</span>
        </button>
        <button 
          onClick={() => setActiveTab('users')}
          className={`px-3 py-2 text-xs rounded-xl font-semibold transition-all flex items-center space-x-1 ${
            activeTab === 'users' ? 'bg-teal-primary text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Pengguna</span>
        </button>
        <button 
          onClick={() => setActiveTab('withdrawals')}
          className={`px-3 py-2 text-xs rounded-xl font-semibold transition-all flex items-center space-x-1 ${
            activeTab === 'withdrawals' ? 'bg-teal-primary text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Penarikan</span>
        </button>
        <button 
          onClick={() => setActiveTab('products')}
          className={`px-3 py-2 text-xs rounded-xl font-semibold transition-all flex items-center space-x-1 ${
            activeTab === 'products' ? 'bg-teal-primary text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Produk</span>
        </button>
        <button 
          onClick={() => setActiveTab('chat')}
          className={`px-3 py-2 text-xs rounded-xl font-semibold transition-all flex items-center space-x-1 ${
            activeTab === 'chat' ? 'bg-teal-primary text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Support Chat</span>
        </button>
      </div>

      {/* Main Sandbox Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* TAB 1: SITE GENERAL SETTINGS */}
        {activeTab === 'settings' && (
          <div className="space-y-4">
            <div className="bg-slate-850 p-4 rounded-2xl border border-slate-850 space-y-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-800 pb-2">
                <Settings className="w-4 h-4 text-teal-accent" />
                <span>Feature Flag & Site Variables</span>
              </h3>
              
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-mono">CS WhatsApp no</label>
                  <input 
                    type="text" 
                    value={csWhatsapp}
                    onChange={(e) => setCsWhatsapp(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-100 font-mono mt-1"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-mono">WhatsApp Group Link</label>
                  <input 
                    type="text" 
                    value={waGroup}
                    onChange={(e) => setWaGroup(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-100 font-mono mt-1"
                  />
                </div>
              </div>

              {/* Maintenance Toggle */}
              <div className="pt-2">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={maintenance} 
                    onChange={(e) => setMaintenance(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-primary bg-slate-800 border-slate-700"
                  />
                  <span className="text-xs font-bold text-white font-display">Aktifkan Maintenance Mode</span>
                </label>
                
                {maintenance && (
                  <div className="mt-2.5">
                    <label className="text-[10px] text-slate-400 uppercase font-mono">Pesan Maintenance</label>
                    <textarea 
                      value={maintenanceMsg}
                      onChange={(e) => setMaintenanceMsg(e.target.value)}
                      rows={2}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 font-sans mt-1"
                    />
                  </div>
                )}
              </div>

              <button 
                onClick={handleSaveSettings}
                className="w-full mt-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-md"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Pengaturan</span>
              </button>
            </div>

            {/* Promo stats adjuster */}
            <form onSubmit={handleSaveStats} className="bg-slate-850 p-4 rounded-2xl border border-slate-850 space-y-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-800 pb-2">
                <Eye className="w-4 h-4 text-teal-accent" />
                <span>Counter Promosi Landing Page</span>
              </h3>
              
              <div className="grid grid-cols-2 gap-3 pb-2">
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-mono">Total Akun Terdaftar</label>
                  <input 
                    type="number"
                    value={promoCounters.registered_users}
                    onChange={(e) => setPromoCounters({ ...promoCounters, registered_users: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2.5 text-xs mt-1 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-mono">Isi Ulang Terproses</label>
                  <input 
                    type="number"
                    value={promoCounters.total_topup_amount}
                    onChange={(e) => setPromoCounters({ ...promoCounters, total_topup_amount: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2.5 text-xs mt-1 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-mono">Penarikan Terbayar</label>
                  <input 
                    type="number"
                    value={promoCounters.total_withdraw_amount}
                    onChange={(e) => setPromoCounters({ ...promoCounters, total_withdraw_amount: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2.5 text-xs mt-1 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-mono">Sukses Transaksi</label>
                  <input 
                    type="number"
                    value={promoCounters.successful_transactions}
                    onChange={(e) => setPromoCounters({ ...promoCounters, successful_transactions: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2.5 text-xs mt-1 text-white font-mono"
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-teal-primary hover:bg-teal-primary/95 text-xs font-bold py-2 rounded-xl text-white shadow"
              >
                Ganti Angka Stats
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: MEMBERS LIST CONTROL */}
        {activeTab === 'users' && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Daftar Akun Penguji ({usersList.length})</h3>
            
            {usersList.map((usr) => (
              <div key={usr.id} className="bg-slate-850 p-4 rounded-2xl border border-slate-800 space-y-3.5">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-white flex items-center space-x-1.5 text-sm sm:text-base">
                      <span>{usr.username}</span>
                      <span className="text-[9px] bg-slate-800 border border-slate-700 text-slate-300 font-mono font-semibold px-2 py-0.5 rounded-full">
                        ID: {usr.id}
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">Telepon: <span className="font-mono text-slate-300">{usr.phone}</span></p>
                  </div>
                  
                  <button 
                    onClick={() => handleToggleUserStatus(usr.id, usr.status)}
                    className={`text-[10px] px-2.5 py-1 rounded font-bold ${
                      usr.status === 'blocked' 
                        ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {usr.status === 'blocked' ? 'BLOCKED (Buka)' : 'ACTIVE (Blokir)'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">Saldo Utama:</span>
                    <span className="text-white">Rp{usr.main_balance.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">Saldo Bonus:</span>
                    <span className="text-white">Rp{usr.bonus_balance.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">Saldo Profit:</span>
                    <span className="text-white">Rp{usr.profit_balance.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">Locked:</span>
                    <span className="text-red-400">Rp{usr.locked_balance.toLocaleString()}</span>
                  </div>
                </div>

                {/* Balance adjusters */}
                <div className="space-y-1.5 border-t border-slate-800/80 pt-2.5">
                  <label className="text-[10px] font-mono text-slate-400 uppercase">Input Suntik / Kurang Saldo (Gunakan Minus - )</label>
                  <div className="flex gap-2">
                    <input 
                      type="number" 
                      id={`adj_amt_${usr.id}`}
                      placeholder="Nominal e.g. 50000"
                      className="flex-1 bg-slate-800 border border-slate-700 text-xs text-white rounded-xl px-2.5 font-mono"
                    />
                    <button 
                      onClick={() => {
                        const el = document.getElementById(`adj_amt_${usr.id}`) as HTMLInputElement;
                        if (el) handleAdjustBalance(usr.id, 'main_balance', el.value);
                      }}
                      className="bg-indigo-600 px-3 py-1.5 text-[10px] font-bold text-white rounded-xl"
                    >
                      Suntik Utama
                    </button>
                    <button 
                      onClick={() => {
                        const el = document.getElementById(`adj_amt_${usr.id}`) as HTMLInputElement;
                        if (el) handleAdjustBalance(usr.id, 'bonus_balance', el.value);
                      }}
                      className="bg-amber-600 px-3 py-1.5 text-[10px] font-bold text-white rounded-xl"
                    >
                      Suntik Bonus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: PENARIKAN (WITHDRAW REVIEW) */}
        {activeTab === 'withdrawals' && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Permintaan Penarikan Dana (Withdrawals)</h3>
            
            {txList.filter(t => t.type === 'withdraw_request').length === 0 ? (
              <p className="text-center py-6 text-slate-500 font-medium text-xs">Belum ada permintaan penarikan terkunci.</p>
            ) : (
              txList.filter(t => t.type === 'withdraw_request').map((tx) => (
                <div key={tx.id} className="bg-slate-850 p-4 rounded-2xl border border-slate-800 space-y-3">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                    <span className="text-xs font-mono font-bold text-teal-accent">ID Trx: {tx.trx_id}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                      tx.status === 'pending' ? 'bg-amber-500/20 text-amber-400' :
                      tx.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                    }`}>
                      {tx.status}
                    </span>
                  </div>

                  <div className="space-y-1 bg-slate-900/40 p-3 rounded-xl border border-slate-800/60 text-xs">
                    <div className="flex justify-between font-mono">
                      <span className="text-slate-400">Nominal Penarikan:</span>
                      <strong className="text-white">Rp{tx.amount.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span className="text-slate-400">Waktu Pengajuan:</span>
                      <span className="text-slate-300">{new Date(tx.created_at).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-mono mt-1 pt-1.5 border-t border-slate-800">
                      <span className="text-slate-400">Nett Transfer:</span>
                      <strong className="text-emerald-400">Rp{(tx.amount * 0.95).toLocaleString()}</strong>
                    </div>
                  </div>

                  {tx.status === 'pending' && (
                    <div className="flex gap-2.5 pt-1">
                      <button 
                        onClick={() => handleApproveWithdrawal(tx.id)}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center space-x-1 shadow"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>SETUJU (Approve)</span>
                      </button>
                      
                      <button 
                        onClick={() => handleRejectWithdrawal(tx.id)}
                        className="flex-1 bg-red-650 hover:bg-slate-700 text-red-400 border border-slate-800 font-bold py-2 rounded-xl text-xs flex items-center justify-center space-x-1"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>TOLAK (Reject)</span>
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: MAPPING MINING PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Kelola Parameter Sasis Produk Miner</h3>
            
            {products.map(p => (
              <div key={p.id} className="bg-slate-850 p-4 rounded-2xl border border-slate-855 space-y-3">
                <div>
                  <h4 className="font-bold text-white text-sm">{p.name}</h4>
                  <span className="text-[10px] bg-slate-800 border border-teal-border/10 text-slate-400 px-2 py-0.5 rounded font-semibold capitalize font-mono mt-1 inline-block">
                    {p.category} Category
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3.5 pt-1">
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono">Harga Sewa (Rp)</label>
                    <input 
                      type="number"
                      id={`p_price_${p.id}`}
                      defaultValue={p.price}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-white font-mono mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono">Limit Stok Unit</label>
                    <input 
                      type="number"
                      id={`p_stock_${p.id}`}
                      defaultValue={p.stock}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-white font-mono mt-0.5"
                    />
                  </div>
                </div>

                <div className="bg-slate-900/40 p-2.5 rounded-xl border border-slate-800 text-[10px] font-mono flex justify-between">
                  <span className="text-slate-400">Profit Harian: Rp{p.profit_per_day.toLocaleString()}</span>
                  <span className="text-teal-accent">ROI: {p.roi_percent.toFixed(0)}%</span>
                </div>

                <button 
                  onClick={() => {
                    const priceVal = (document.getElementById(`p_price_${p.id}`) as HTMLInputElement)?.value;
                    const stockVal = (document.getElementById(`p_stock_${p.id}`) as HTMLInputElement)?.value;
                    handleUpdateProduct(p.id, priceVal, stockVal);
                  }}
                  className="w-full bg-sky-650 hover:bg-sky-600 text-white font-bold py-1.5 rounded-xl text-xs transition"
                >
                  Sava Perubahan
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: CS CHAT MODERATION REPLY */}
        {activeTab === 'chat' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Live Customer Thread Support</h3>
            
            <div className="bg-slate-850 p-4 rounded-2xl border border-slate-800 flex flex-col h-[280px]">
              {/* Message scroll log window */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
                {chats.map((msg, i) => (
                  <div key={i} className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-2.5 rounded-xl max-w-[85%] ${
                      msg.sender === 'admin' ? 'bg-teal-primary text-white text-right' : 'bg-slate-800 text-slate-200 border border-slate-700'
                    }`}>
                      <p className="font-semibold leading-snug">{msg.message}</p>
                      <span className="text-[8px] opacity-60 block mt-1 font-mono">{msg.sender.toUpperCase()} | {new Date(msg.created_at).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Form input replies */}
              <form onSubmit={handleAdminReply} className="mt-3 flex gap-2 shrink-0">
                <input 
                  type="text" 
                  value={replyInput}
                  onChange={(e) => setReplyInput(e.target.value)}
                  placeholder="Ketik balasan untuk membantu user..."
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button 
                  type="submit"
                  className="bg-teal-primary hover:bg-teal-primary-light text-white font-bold px-4 rounded-xl text-xs shrink-0"
                >
                  Kirim CS
                </button>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
