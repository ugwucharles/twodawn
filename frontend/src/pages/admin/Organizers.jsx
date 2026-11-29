import { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import { Users, Plus, Edit2, Trash2, Shield, Search, Landmark, Loader2, X } from 'lucide-react';
import TablePagination from '../../components/admin/TablePagination';

const DEFAULT_BANKS = [
  { name: 'Access Bank', code: '044' },
  { name: 'Access Bank (Diamond)', code: '063' },
  { name: 'Ecobank Nigeria', code: '050' },
  { name: 'Fidelity Bank', code: '070' },
  { name: 'First Bank of Nigeria', code: '011' },
  { name: 'First City Monument Bank (FCMB)', code: '214' },
  { name: 'Guaranty Trust Bank (GTBank)', code: '058' },
  { name: 'Heritage Bank', code: '030' },
  { name: 'Jaiz Bank', code: '301' },
  { name: 'Keystone Bank', code: '082' },
  { name: 'Kuda Bank', code: '50211' },
  { name: 'Moniepoint MFB', code: '50515' },
  { name: 'OPay Digital Services Limited (PayCom)', code: '999992' },
  { name: 'Optimus Bank', code: '107' },
  { name: 'PalmPay', code: '999991' },
  { name: 'Parallex Bank', code: '104' },
  { name: 'Polaris Bank', code: '076' },
  { name: 'Premium Trust Bank', code: '105' },
  { name: 'Providus Bank', code: '101' },
  { name: 'Rubies MFB', code: '125' },
  { name: 'Signature Bank', code: '106' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Standard Chartered Bank', code: '068' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'Suntrust Bank', code: '100' },
  { name: 'TAJ Bank', code: '302' },
  { name: 'Titan Trust Bank', code: '102' },
  { name: 'Union Bank of Nigeria', code: '032' },
  { name: 'United Bank For Africa (UBA)', code: '033' },
  { name: 'Unity Bank', code: '215' },
  { name: 'VFD Microfinance Bank', code: '566' },
  { name: 'Wema Bank', code: '035' },
  { name: 'Zenith Bank', code: '057' },
];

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
      bank_code: organizer.bank_code || '',
      bank_name: organizer.bank_name || '',
      account_number: organizer.account_number || '',
      account_name: organizer.account_name || '',
    });
    setModalOpen(true);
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
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">Loading Promoter Registry...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold tracking-widest uppercase mb-2">
            <Users className="w-3 h-3 text-purple-400" />
            <span>// DIRECTORY &amp; AUDIT</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Promoter Registry
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Verified organizers, event creators, and Paystack split subaccounts on 2DAWN
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-5 py-3 bg-[#7c3aed] hover:bg-[#6d28d9] text-white rounded-2xl font-bold uppercase tracking-wider text-xs transition-all shadow-lg shadow-purple-900/40 flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Promoter</span>
        </button>
      </div>

      {/* Search Filter Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by promoter name, email, or @handle..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-11 pr-4 py-3.5 bg-zinc-950/80 backdrop-blur-xl border border-zinc-800 rounded-2xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 font-medium"
        />
      </div>

      {/* Organizers Card Grid */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-800/80">
          <h2 className="text-base font-bold text-white font-mono uppercase tracking-wider">
            All Registered Accounts ({filteredOrganizers.length})
          </h2>
        </div>

        <div className="space-y-4">
          {paginatedOrganizers.length > 0 ? (
            paginatedOrganizers.map((org, index) => (
              <div 
                key={org.id || index} 
                className="flex flex-col md:flex-row md:items-center justify-between p-5 bg-black/60 border border-zinc-800/90 rounded-2xl gap-4 hover:border-purple-500/40 transition-all group"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-800 to-violet-600 flex items-center justify-center font-bold text-white text-base shadow-md shadow-purple-950/50 shrink-0">
                    {org.name?.slice(0, 2).toUpperCase() || 'OG'}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">{org.name}</p>
                      <span className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 text-[10px] border border-purple-500/20 font-mono font-bold uppercase tracking-wider">
                        <Shield className="w-2.5 h-2.5" />
                        <span>Verified</span>
                      </span>
                      {org.paystack_subaccount_code && (
                        <span className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] border border-emerald-500/20 font-mono font-bold tracking-wider">
                          <Landmark className="w-2.5 h-2.5" />
                          <span>Split: {org.paystack_subaccount_code}</span>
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
                        Volume: <strong className="text-emerald-400">₦{((org.total_revenue || 0) / 100).toLocaleString()}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                  <button
                    onClick={() => openEditModal(org)}
                    className="p-2.5 text-zinc-400 hover:text-white hover:bg-zinc-800/80 rounded-xl transition-colors border border-zinc-800"
                    title="Edit account & payout bank"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteOrganizer(org.id)}
                    className="p-2.5 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors border border-zinc-800 hover:border-rose-500/30"
                    title="Delete account"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-16">
              <Users className="w-12 h-12 mx-auto text-zinc-600 mb-3" />
              <p className="text-zinc-500 font-mono text-xs">No promoters matching your query</p>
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
              itemLabel="promoters"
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
                  {editingOrganizer ? 'Edit Promoter Account' : 'Register New Promoter'}
                </h2>
                <p className="text-xs text-zinc-500 font-mono mt-0.5">// UCC ACCOUNT &amp; PAYSTACK SUBACCOUNT CONTROLLER</p>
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
                  Organizer Legal Name / Brand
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
                  Corporate Email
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
                  Username (@handle)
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
                    Temporary Master Key / Password
                  </label>
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Enter secure initial password"
                    className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                  />
                </div>
              )}

              {/* Paystack Payout Bank Details (Admin Override) */}
              <div className="pt-4 border-t border-zinc-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono text-purple-400 uppercase tracking-wider">
                    Paystack Split Payout Account
                  </span>
                  {editingOrganizer?.paystack_subaccount_code && (
                    <code className="text-[11px] font-mono text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-500/30">
                      {editingOrganizer.paystack_subaccount_code}
                    </code>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400">
                  Verified with Paystack on save. Updating this updates the organizer&apos;s Paystack subaccount in place.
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
                    <option value="">-- Select Settlement Bank --</option>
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
                      Resolved Account Name
                    </label>
                    {resolvingBank && (
                      <span className="flex items-center text-[11px] text-purple-400 font-mono">
                        <Loader2 className="w-3 h-3 animate-spin mr-1" />
                        Resolving...
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={formData.account_name}
                    placeholder="Auto-resolved via Paystack"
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
                  {saving ? 'Saving...' : 'Save Promoter'}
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
