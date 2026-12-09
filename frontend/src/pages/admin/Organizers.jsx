import { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import { Users, Plus, Edit2, Trash2, Search, Loader2, X, RefreshCw } from 'lucide-react';
import TablePagination from '../../components/admin/TablePagination';

const DEFAULT_BANKS = [
  { name: 'Access Bank', code: '044' },
  { name: 'Ecobank Nigeria', code: '050' },
  { name: 'Fidelity Bank', code: '070' },
  { name: 'First Bank of Nigeria', code: '011' },
  { name: 'First City Monument Bank (FCMB)', code: '214' },
  { name: 'Guaranty Trust Bank (GTBank)', code: '058' },
  { name: 'Jaiz Bank', code: '301' },
  { name: 'Keystone Bank', code: '082' },
  { name: 'Kuda Bank', code: '090267' },
  { name: 'Moniepoint Microfinance Bank', code: '090405' },
  { name: 'OPay Digital Services Limited', code: '100004' },
  { name: 'PalmPay', code: '100033' },
  { name: 'PocketApp', code: '100042' },
  { name: 'Polaris Bank', code: '076' },
  { name: 'Providus Bank', code: '101' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Standard Chartered Bank', code: '068' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'Union Bank of Nigeria', code: '032' },
  { name: 'United Bank For Africa (UBA)', code: '033' },
  { name: 'Unity Bank', code: '215' },
  { name: 'VFD Microfinance Bank', code: '090110' },
  { name: 'Wema Bank', code: '035' },
  { name: 'Zenith Bank', code: '057' },
];

const LEGACY_BANK_MAP = {
  '999992': '100004',
  '999991': '100033',
  '50211': '090267',
  '50515': '090405',
  '566': '090110',
  '063': '044',
  '51204': '100042',
  '090531': '100042',
};

function AdminOrganizers() {
  const [organizers, setOrganizers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [banks, setBanks] = useState(DEFAULT_BANKS);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 6;

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrganizer, setEditingOrganizer] = useState(null);
  const [resolvingBank, setResolvingBank] = useState(false);
  const [bankError, setBankError] = useState('');
  const [saving, setSaving] = useState(false);
  const [syncingSplits, setSyncingSplits] = useState(false);
  const [syncNotice, setSyncNotice] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    username: '',
    password: '',
    bank_code: '',
    bank_name: '',
    account_number: '',
    account_name: '',
  });

  useEffect(() => {
    fetchOrganizers();
    fetchBanks();
  }, []);

  const fetchOrganizers = async () => {
    try {
      const response = await api.get('/ucc/organizers');
      setOrganizers(response.data.organizers || []);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load organizers', err);
      setLoading(false);
    }
  };

  const fetchBanks = async () => {
    try {
      const response = await api.get('/ucc/bank/list');
      if (response.data?.banks && response.data.banks.length > 0) {
        setBanks(response.data.banks);
      }
    } catch (err) {
      console.error('Failed to load bank list, using default banks', err);
    }
  };

  const resolveBankAccount = async (accountNum, bankCode) => {
    if (!accountNum || accountNum.length !== 10 || !bankCode) return;
    setResolvingBank(true);
    setBankError('');
    try {
      const res = await api.get(`/ucc/bank/resolve?account_number=${accountNum}&bank_code=${bankCode}`);
      if (res.data?.ok) {
        setFormData(prev => ({ ...prev, account_name: res.data.account_name || '' }));
      } else {
        setBankError('Could not verify account name');
        setFormData(prev => ({ ...prev, account_name: '' }));
      }
    } catch (err) {
      setBankError(err.response?.data?.message || 'Could not verify account name');
      setFormData(prev => ({ ...prev, account_name: '' }));
    } finally {
      setResolvingBank(false);
    }
  };

  const handleBankChange = (e) => {
    const code = e.target.value;
    const selected = banks.find(b => b.code === code);
    const bankName = selected ? selected.name : '';
    setFormData(prev => {
      const next = { ...prev, bank_code: code, bank_name: bankName, account_name: '' };
      if (prev.account_number.length === 10 && code) {
        resolveBankAccount(prev.account_number, code);
      }
      return next;
    });
  };

  const handleAccountNumberChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
    setFormData(prev => {
      const next = { ...prev, account_number: digits, account_name: '' };
      if (digits.length === 10 && prev.bank_code) {
        resolveBankAccount(digits, prev.bank_code);
      }
      return next;
    });
  };

  const handleDeleteOrganizer = async (organizerId) => {
    if (!window.confirm('Are you sure you want to delete this organizer? This will delete their account.')) return;
    try {
      const res = await api.delete(`/ucc/organizers/${organizerId}`);
      if (res.data.ok) {
        setOrganizers(organizers.filter(o => o.id !== organizerId));
      }
    } catch (err) {
      console.error('Failed to delete organizer', err);
      alert(err.response?.data?.error || 'Failed to delete organizer');
    }
  };

  const openCreateModal = () => {
    setEditingOrganizer(null);
    setBankError('');
    setFormData({
      name: '',
      email: '',
      username: '',
      password: '',
      bank_code: '',
      bank_name: '',
      account_number: '',
      account_name: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (organizer) => {
    setEditingOrganizer(organizer);
    setBankError('');
    setFormData({
      name: organizer.name || '',
      email: organizer.email || '',
      username: organizer.username || '',
      password: '',
      bank_code: LEGACY_BANK_MAP[organizer.bank_code] || organizer.bank_code || '',
      bank_name: organizer.bank_name || '',
      account_number: organizer.account_number || '',
      account_name: organizer.account_name || '',
    });
    setModalOpen(true);
  };

  const handleSyncAllSplits = async () => {
    setSyncingSplits(true);
    setSyncNotice(null);
    try {
      const res = await api.post('/ucc/organizers/sync-subaccounts');
      if (res.data?.ok) {
        const failedItems = (res.data.results || []).filter((r) => r.status === 'failed');
        setSyncNotice({
          ok: failedItems.length === 0,
          message: `Synced ${res.data.synced} organizer(s) to Flutterwave Split, ${res.data.already_linked} already linked, ${res.data.no_bank} missing bank details${res.data.failed > 0 ? `, ${res.data.failed} failed` : ''}.`,
          failedItems,
        });
        fetchOrganizers();
      }
    } catch (err) {
      setSyncNotice({
        ok: false,
        message: err.response?.data?.error || 'Failed to sync Flutterwave split subaccounts',
      });
    } finally {
      setSyncingSplits(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingOrganizer) {
        const payload = {
          name: formData.name,
          email: formData.email,
          username: formData.username,
          bank_code: formData.bank_code,
          bank_name: formData.bank_name,
          account_number: formData.account_number,
        };
        const res = await api.patch(`/ucc/organizers/${editingOrganizer.id}`, payload);
        if (res.data.ok) {
          fetchOrganizers();
          setModalOpen(false);
        }
      } else {
        const res = await api.post('/ucc/organizers', formData);
        if (res.data.ok) {
          fetchOrganizers();
          setModalOpen(false);
        }
      }
    } catch (err) {
      console.error('Failed to save organizer', err);
      alert(err.response?.data?.error || 'Failed to save organizer');
    } finally {
      setSaving(false);
    }
  };

  const filteredOrganizers = useMemo(() => {
    return organizers.filter(o => 
      o.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.username?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [organizers, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredOrganizers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrganizers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredOrganizers.slice(start, start + PAGE_SIZE);
  }, [filteredOrganizers, safePage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-4">
        <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">Loading organizers...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Organizers
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Manage organizers, accounts, and bank payout details
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSyncAllSplits}
            disabled={syncingSplits}
            className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-xl font-bold uppercase tracking-wider text-xs transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingSplits ? 'animate-spin' : ''}`} />
            <span>{syncingSplits ? 'Syncing Splits...' : 'Sync Flutterwave Splits'}</span>
          </button>
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-[#7c3aed] hover:bg-[#6d28d9] text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-all shadow-md shadow-purple-900/40 flex items-center justify-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Organizer</span>
          </button>
        </div>
      </div>

      {syncNotice && (
        <div className={`p-4 rounded-xl border text-xs font-mono space-y-2 ${
          syncNotice.ok
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
        }`}>
          <p>{syncNotice.message}</p>
          {Array.isArray(syncNotice.failedItems) && syncNotice.failedItems.length > 0 && (
            <ul className="space-y-1 pt-1 border-t border-amber-500/20 text-[11px] text-rose-300">
              {syncNotice.failedItems.map((item) => (
                <li key={item.id || item.name}>
                  • <strong>{item.name}</strong> ({item.bank_name || 'No bank'} / code: {item.bank_code || '—'} / {item.account_number || '—'}): {item.error}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Search Filter Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by name, email, or username..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-zinc-950/80 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 font-medium"
        />
      </div>

      {/* Organizers Card Grid */}
      <div className="bg-zinc-950/80 border border-zinc-800/90 rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-zinc-800/80">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
            All Organizers ({filteredOrganizers.length})
          </h2>
        </div>

        <div className="space-y-3">
          {paginatedOrganizers.length > 0 ? (
            paginatedOrganizers.map((org, index) => (
              <div 
                key={org.id || index} 
                className="flex flex-col md:flex-row md:items-center justify-between p-4 sm:p-5 bg-zinc-900/40 border border-zinc-800 rounded-xl gap-4 hover:border-purple-500/40 transition-all group"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#7c3aed] flex items-center justify-center font-bold text-white text-xs uppercase shadow-sm shrink-0">
                    {org.name?.slice(0, 2).toUpperCase() || 'OG'}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">{org.name}</p>
                      <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 text-[10px] border border-purple-500/20 font-mono font-bold uppercase tracking-wider">
                        Verified
                      </span>
                      {(org.flutterwave_subaccount_id || org.paystack_subaccount_code) && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] border border-emerald-500/20 font-mono font-bold tracking-wider">
                          Split: {org.flutterwave_subaccount_id || org.paystack_subaccount_code}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 mt-1 font-mono">
                      @{org.username} • {org.email}
                    </p>
                    {org.account_number && (
                      <p className="text-[11px] text-zinc-500 mt-0.5 font-mono">
                        Payout: {org.bank_name || org.bank_code} • {org.account_number} ({org.account_name})
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-3">
                      <span className="text-xs font-mono text-zinc-300 bg-zinc-900/80 px-2.5 py-1 rounded-xl border border-zinc-800">
                        Events: <strong className="text-white">{org.events_count || 0}</strong>
                      </span>
                      <span className="text-xs font-mono text-zinc-300 bg-zinc-900/80 px-2.5 py-1 rounded-xl border border-zinc-800">
                        Sales: <strong className="text-emerald-400">₦{((org.total_revenue || 0) / 100).toLocaleString()}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                  <button
                    onClick={() => openEditModal(org)}
                    className="p-2.5 text-zinc-400 hover:text-white hover:bg-zinc-800/80 rounded-xl transition-colors border border-zinc-800"
                    title="Edit organizer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteOrganizer(org.id)}
                    className="p-2.5 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors border border-zinc-800 hover:border-rose-500/30"
                    title="Delete organizer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-16">
              <Users className="w-12 h-12 mx-auto text-zinc-600 mb-3" />
              <p className="text-zinc-500 font-mono text-xs">No organizers found</p>
            </div>
          )}
        </div>

        {filteredOrganizers.length > PAGE_SIZE && (
          <div className="mt-6">
            <TablePagination
              page={safePage}
              totalPages={totalPages}
              total={filteredOrganizers.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
              itemLabel="organizers"
            />
          </div>
        )}
      </div>

      {/* Create / Edit Organizer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl p-8 space-y-6 relative overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {editingOrganizer ? 'Edit Organizer' : 'Add New Organizer'}
                </h2>
                <p className="text-xs text-zinc-500 font-mono mt-0.5">ORGANIZER ACCOUNT &amp; BANK DETAILS</p>
              </div>
              <button 
                onClick={() => setModalOpen(false)} 
                className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-900 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                  Organizer Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Eclipse Entertainment"
                  className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. host@eclipse.ng"
                  className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="e.g. eclipseng"
                  className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                />
              </div>

              {!editingOrganizer && (
                <div>
                  <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Enter password"
                    className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                  />
                </div>
              )}

              {/* Payout Bank Details (Admin Override) */}
              <div className="pt-4 border-t border-zinc-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono text-purple-400 uppercase tracking-wider">
                    Bank Account for Payouts
                  </span>
                  {(editingOrganizer?.flutterwave_subaccount_id || editingOrganizer?.paystack_subaccount_code) && (
                    <code className="text-[11px] font-mono text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-500/30">
                      {editingOrganizer.flutterwave_subaccount_id || editingOrganizer.paystack_subaccount_code}
                    </code>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400">
                  Bank details are verified automatically with Flutterwave.
                </p>

                <div>
                  <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1">
                    Bank Name
                  </label>
                  <select
                    value={formData.bank_code}
                    onChange={handleBankChange}
                    className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                  >
                    <option value="">-- Select Bank --</option>
                    {banks.map((b, i) => (
                      <option key={`${b.code}-${i}`} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1">
                    Account Number (10 digits)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={formData.account_number}
                    onChange={handleAccountNumberChange}
                    placeholder="0123456789"
                    className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider">
                      Account Name
                    </label>
                    {resolvingBank && (
                      <span className="flex items-center text-[11px] text-purple-400 font-mono">
                        <Loader2 className="w-3 h-3 animate-spin mr-1" />
                        Verifying...
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={formData.account_name}
                    placeholder="Auto-verified with Flutterwave"
                    className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-2xl text-xs font-mono text-emerald-400 cursor-not-allowed"
                  />
                  {bankError && <p className="text-xs text-rose-400 mt-1">{bankError}</p>}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-3 border border-zinc-800 hover:bg-zinc-900 text-zinc-400 rounded-2xl text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || resolvingBank}
                  className="px-6 py-3 bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-50 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-purple-900/40"
                >
                  {saving ? 'Saving...' : 'Save Organizer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminOrganizers;
