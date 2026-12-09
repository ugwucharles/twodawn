import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  Landmark,
  Check,
  X,
  Calendar,
  RefreshCw,
  Send,
  ShieldCheck,
  Zap,
  Users,
  Wallet,
  Clock,
  ArrowUpRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const FALLBACK_BANKS = [
  { name: 'Access Bank', code: '044' },
  { name: 'Ecobank Nigeria', code: '050' },
  { name: 'Fidelity Bank', code: '070' },
  { name: 'First Bank of Nigeria', code: '011' },
  { name: 'First City Monument Bank (FCMB)', code: '214' },
  { name: 'Guaranty Trust Bank (GTBank)', code: '058' },
  { name: 'Kuda Bank', code: '090267' },
  { name: 'Moniepoint MFB', code: '090405' },
  { name: 'OPay Digital Services Limited', code: '100004' },
  { name: 'PalmPay', code: '100033' },
  { name: 'PocketApp', code: '100042' },
  { name: 'Polaris Bank', code: '076' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'Union Bank of Nigeria', code: '032' },
  { name: 'United Bank For Africa (UBA)', code: '033' },
  { name: 'VFD Microfinance Bank', code: '090110' },
  { name: 'Wema Bank', code: '035' },
  { name: 'Zenith Bank', code: '057' },
];

function AdminWithdrawals() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [balance, setBalance] = useState(null);
  const [transfers, setTransfers] = useState([]);
  const [splits, setSplits] = useState({
    total_organizers: 0,
    active_count: 0,
    pending_sync_count: 0,
    missing_bank_count: 0,
    active_organizers: [],
  });
  const [legacyWithdrawals, setLegacyWithdrawals] = useState([]);
  const [activeTab, setActiveTab] = useState('transfers');
  const [actioningId, setActioningId] = useState(null);
  const [error, setError] = useState(null);

  // Direct Payout Modal State
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [banks, setBanks] = useState(FALLBACK_BANKS);
  const [payoutForm, setPayoutForm] = useState({
    bank_code: '',
    bank_name: '',
    account_number: '',
    amount: '',
    narration: '',
  });
  const [verifyingAccount, setVerifyingAccount] = useState(false);
  const [verifiedName, setVerifiedName] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [sendingPayout, setSendingPayout] = useState(false);
  const [payoutResult, setPayoutResult] = useState(null);

  useEffect(() => {
    fetchOverview();
    fetchBanks();
  }, []);

  const fetchOverview = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await api.get('/ucc/payouts/overview');
      if (response.data?.ok) {
        setBalance(response.data.balance || null);
        setTransfers(response.data.transfers || []);
        setSplits(
          response.data.splits || {
            total_organizers: 0,
            active_count: 0,
            pending_sync_count: 0,
            missing_bank_count: 0,
            active_organizers: [],
          }
        );
        setLegacyWithdrawals(response.data.legacy_withdrawals || []);
      }
    } catch (err) {
      console.error('Failed to load payouts overview', err);
      setError(err.response?.data?.error || 'Failed to load Flutterwave payouts overview');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchBanks = async () => {
    try {
      const res = await api.get('/ucc/bank/list');
      if (res.data?.ok && Array.isArray(res.data.banks) && res.data.banks.length > 0) {
        setBanks(res.data.banks);
      }
    } catch (_) {
      // Keep fallback banks
    }
  };

  const handleLegacyAction = async (id, action) => {
    setActioningId(id);
    try {
      await api.patch(`/ucc/withdrawals/${id}/${action}`);
      await fetchOverview(true);
    } catch (err) {
      console.error(`Failed to ${action} withdrawal request`, err);
      alert(err.response?.data?.error || `Failed to ${action} request`);
    } finally {
      setActioningId(null);
    }
  };

  const handleVerifyAccount = async (bankCodeOverride, accountNumOverride, bankNameOverride) => {
    const code = bankCodeOverride ?? payoutForm.bank_code;
    const acc = (accountNumOverride ?? payoutForm.account_number).trim();
    const bName = bankNameOverride ?? payoutForm.bank_name;
    if (!code || !/^\d{10}$/.test(acc)) {
      setVerifiedName('');
      setVerifyError('');
      return;
    }
    setVerifyingAccount(true);
    setVerifiedName('');
    setVerifyError('');
    try {
      const res = await api.post('/ucc/bank/resolve', {
        bank_code: code,
        bank_name: bName,
        account_number: acc,
      });
      if (res.data?.ok && res.data.account_name) {
        setVerifiedName(res.data.account_name);
      } else {
        setVerifyError(res.data?.error || 'Could not verify bank account');
      }
    } catch (err) {
      setVerifyError(err.response?.data?.error || 'Could not verify bank account');
    } finally {
      setVerifyingAccount(false);
    }
  };

  const handleSendDirectPayout = async (e) => {
    e.preventDefault();
    if (!verifiedName) {
      setVerifyError('Please verify the recipient bank account first.');
      return;
    }
    setSendingPayout(true);
    setPayoutResult(null);
    try {
      const res = await api.post('/ucc/payouts/send', {
        account_bank: payoutForm.bank_code,
        bank_name: payoutForm.bank_name,
        account_number: payoutForm.account_number.trim(),
        amount: Number(payoutForm.amount),
        narration: payoutForm.narration.trim(),
      });
      if (res.data?.ok) {
        setPayoutResult({ ok: true, message: res.data.message || 'Payout queued successfully!' });
        setPayoutForm({ bank_code: '', bank_name: '', account_number: '', amount: '', narration: '' });
        setVerifiedName('');
        setVerifyError('');
        await fetchOverview(true);
      }
    } catch (err) {
      setPayoutResult({
        ok: false,
        message: err.response?.data?.error || 'Failed to send Flutterwave payout',
      });
    } finally {
      setSendingPayout(false);
    }
  };

  const formatNaira = (val) =>
    `₦${Number(val || 0).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const getStatusBadge = (status) => {
    const s = String(status || '').toUpperCase();
    if (s === 'SUCCESSFUL' || s === 'APPROVED') {
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    }
    if (s === 'PENDING' || s === 'NEW') {
      return 'bg-amber-500/10 text-amber-300 border-amber-500/30';
    }
    return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-4">
        <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">
          Loading Flutterwave payouts...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Payouts &amp; Splits
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Live Flutterwave Split settlements and direct catch-up payouts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => fetchOverview(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 rounded-xl text-xs font-bold font-mono transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => {
              setPayoutResult(null);
              setVerifyError('');
              setPayoutModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#7c3aed] hover:bg-[#6d28d9] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-purple-900/40"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Direct Payout</span>
          </button>
        </div>
      </div>

      {/* Automatic Split Mode Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">
              Automatic Flutterwave Split is Active
            </p>
            <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
              Organizers no longer request manual withdrawals. Ticket revenue splits automatically to each organizer&apos;s linked bank account on checkout, while 2DAWN keeps the platform fee. Use <strong className="text-zinc-200">Direct Payout</strong> only for catch-up transfers on orders purchased before an organizer linked their bank.
            </p>
          </div>
        </div>
        <Link
          to="/ucc/organizers"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-xl text-xs font-mono font-bold shrink-0 self-start sm:self-center transition-colors"
        >
          <span>Manage Splits</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono">
          {error}
        </div>
      )}

      {/* 3 Live KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-zinc-950/80 border border-zinc-800/90 rounded-2xl p-5 flex items-start justify-between">
          <div>
            <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-bold">
              Flutterwave Available
            </p>
            <p className="text-2xl font-black text-emerald-400 font-mono mt-1.5">
              {balance ? formatNaira(balance.available_balance) : '—'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">Settled NGN ready to disburse</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-zinc-950/80 border border-zinc-800/90 rounded-2xl p-5 flex items-start justify-between">
          <div>
            <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-bold">
              Unsettled Ledger
            </p>
            <p className="text-2xl font-black text-white font-mono mt-1.5">
              {balance ? formatNaira(balance.ledger_balance) : '—'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">Clearing from recent ticket sales</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-zinc-950/80 border border-zinc-800/90 rounded-2xl p-5 flex items-start justify-between">
          <div>
            <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-bold">
              Active Split Organizers
            </p>
            <p className="text-2xl font-black text-white font-mono mt-1.5">
              {splits.active_count}{' '}
              <span className="text-sm font-semibold text-zinc-500">/ {splits.total_organizers}</span>
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              {splits.pending_sync_count > 0
                ? `${splits.pending_sync_count} pending sync · ${splits.missing_bank_count} no bank`
                : `${splits.missing_bank_count} without bank details yet`}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Content Card with Tabs */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-4 sm:p-8 shadow-2xl overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 mb-6 pb-4 border-b border-zinc-800/80">
          <button
            onClick={() => setActiveTab('transfers')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
              activeTab === 'transfers'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
            }`}
          >
            Flutterwave Transfers ({transfers.length})
          </button>

          <button
            onClick={() => setActiveTab('splits')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
              activeTab === 'splits'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
            }`}
          >
            Active Split Accounts ({splits.active_organizers.length})
          </button>

          {legacyWithdrawals.length > 0 && (
            <button
              onClick={() => setActiveTab('legacy')}
              className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                activeTab === 'legacy'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              Legacy Requests ({legacyWithdrawals.length})
            </button>
          )}
        </div>

        {/* TAB 1: Live Flutterwave Transfers */}
        {activeTab === 'transfers' && (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {transfers.length > 0 ? (
                transfers.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 bg-black/60 border border-zinc-800/90 rounded-2xl space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{t.full_name || 'Recipient'}</p>
                        <p className="text-xs text-zinc-400 font-mono truncate">
                          {t.account_number} · {t.bank_name}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border shrink-0 ${getStatusBadge(
                          t.status
                        )}`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-black text-sm text-emerald-400 font-mono">
                        {formatNaira(t.amount)}
                        <span className="text-[10px] text-zinc-500 font-normal ml-1.5">
                          (Fee: ₦{t.fee})
                        </span>
                      </span>
                      <span className="text-[11px] text-zinc-500 font-mono">
                        {t.created_at
                          ? new Date(t.created_at).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </span>
                    </div>
                    {t.narration && (
                      <p className="text-[11px] text-zinc-400 bg-zinc-900/70 rounded-lg px-2.5 py-1.5 font-mono">
                        {t.narration}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <Landmark className="w-10 h-10 mx-auto text-zinc-600 mb-2" />
                  <p className="text-zinc-500 font-mono text-xs">No direct Flutterwave transfers yet</p>
                </div>
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800/80 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">
                    <th className="pb-4 pr-4">Beneficiary</th>
                    <th className="pb-4 px-4">Narration &amp; Ref</th>
                    <th className="pb-4 px-4">Amount</th>
                    <th className="pb-4 px-4">Date</th>
                    <th className="pb-4 pl-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {transfers.length > 0 ? (
                    transfers.map((t) => (
                      <tr key={t.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 pr-4">
                          <div className="flex items-start space-x-2.5">
                            <Landmark className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
                            <div className="text-xs">
                              <p className="font-bold text-white">{t.full_name || 'Recipient'}</p>
                              <p className="text-zinc-400 font-mono mt-0.5">
                                {t.account_number} · <strong className="text-zinc-300">{t.bank_name}</strong>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <p className="text-xs text-zinc-200 max-w-xs truncate">{t.narration || '—'}</p>
                          <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{t.reference}</p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-black text-sm text-emerald-400 font-mono">
                            {formatNaira(t.amount)}
                          </p>
                          <p className="text-[10px] text-zinc-500 font-mono">Fee: ₦{t.fee}</p>
                        </td>
                        <td className="py-4 px-4 text-xs text-zinc-400 font-mono">
                          <div className="flex items-center space-x-1.5">
                            <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                            <span>
                              {t.created_at
                                ? new Date(t.created_at).toLocaleDateString('en-GB', {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 pl-4 text-right">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${getStatusBadge(
                              t.status
                            )}`}
                          >
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-12 text-center">
                        <Landmark className="w-10 h-10 mx-auto text-zinc-600 mb-2" />
                        <p className="text-zinc-500 font-mono text-xs">
                          No direct Flutterwave transfers recorded yet
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* TAB 2: Active Split Subaccounts */}
        {activeTab === 'splits' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800/80 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">
                  <th className="pb-4 pr-4">Organizer</th>
                  <th className="pb-4 px-4">Linked Payout Account</th>
                  <th className="pb-4 pl-4 text-right">Flutterwave Subaccount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {splits.active_organizers.length > 0 ? (
                  splits.active_organizers.map((o) => (
                    <tr key={o.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-4 pr-4">
                        <p className="text-sm font-bold text-white">{o.name}</p>
                        <p className="text-xs text-zinc-500 font-mono">{o.email}</p>
                      </td>
                      <td className="py-4 px-4 text-xs">
                        <p className="font-bold text-white">{o.account_name || o.name}</p>
                        <p className="text-zinc-400 font-mono mt-0.5">
                          {o.account_number} · <strong className="text-zinc-300">{o.bank_name}</strong>
                        </p>
                      </td>
                      <td className="py-4 pl-4 text-right">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                          <ShieldCheck className="w-3 h-3" />
                          <span>{o.subaccount_id}</span>
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="py-12 text-center text-zinc-500 font-mono text-xs">
                      No organizers linked to Flutterwave Split yet. Go to Organizers to sync.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: Legacy Manual Withdrawal Requests (Archive) */}
        {activeTab === 'legacy' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800/80 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">
                  <th className="pb-4 pr-4">Organizer</th>
                  <th className="pb-4 px-4">Bank Account</th>
                  <th className="pb-4 px-4">Amount</th>
                  <th className="pb-4 px-4">Requested</th>
                  <th className="pb-4 pl-4 text-right">Status / Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {legacyWithdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 pr-4">
                      <p className="text-sm font-bold text-white">{w.organizer_name || 'Organizer'}</p>
                      <p className="text-xs text-zinc-500 font-mono">{w.organizer_email}</p>
                    </td>
                    <td className="py-4 px-4 text-xs">
                      <p className="font-bold text-white">{w.account_name}</p>
                      <p className="text-zinc-400 font-mono">
                        {w.account_number} · {w.bank_name}
                      </p>
                    </td>
                    <td className="py-4 px-4 font-black text-sm text-emerald-400 font-mono">
                      {formatNaira(w.amount)}
                    </td>
                    <td className="py-4 px-4 text-xs text-zinc-400 font-mono">
                      {new Date(w.created_at).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-4 pl-4 text-right">
                      {w.status === 'pending' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handleLegacyAction(w.id, 'approve')}
                            disabled={actioningId !== null}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/30 rounded-xl text-xs font-bold font-mono transition-all disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => handleLegacyAction(w.id, 'reject')}
                            disabled={actioningId !== null}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/30 rounded-xl text-xs font-bold font-mono transition-all disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase border ${getStatusBadge(
                            w.status
                          )}`}
                        >
                          {w.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Direct Catch-Up Payout Modal */}
      {payoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div>
                <h2 className="text-lg font-extrabold text-white">Send Direct Payout</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Send a one-off Flutterwave transfer from 2DAWN&apos;s available NGN balance
                </p>
              </div>
              <button
                onClick={() => setPayoutModalOpen(false)}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {payoutResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-mono flex items-start gap-2.5 ${
                  payoutResult.ok
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {payoutResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{payoutResult.message}</span>
              </div>
            )}

            <form onSubmit={handleSendDirectPayout} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                  Bank
                </label>
                <select
                  required
                  value={payoutForm.bank_code}
                  onChange={(e) => {
                    const selected = banks.find((b) => String(b.code) === e.target.value);
                    const nextCode = e.target.value;
                    const nextName = selected?.name || '';
                    setPayoutForm((prev) => ({ ...prev, bank_code: nextCode, bank_name: nextName }));
                    if (payoutForm.account_number.trim().length === 10) {
                      handleVerifyAccount(nextCode, payoutForm.account_number, nextName);
                    } else {
                      setVerifiedName('');
                      setVerifyError('');
                    }
                  }}
                  className="w-full px-3.5 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="">Select Nigerian Bank...</option>
                  {banks.map((b) => (
                    <option key={`${b.code}-${b.name}`} value={b.code}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                  10-Digit Account Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="e.g. 3156563023"
                    value={payoutForm.account_number}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setPayoutForm((prev) => ({ ...prev, account_number: val }));
                      if (val.length === 10 && payoutForm.bank_code) {
                        handleVerifyAccount(payoutForm.bank_code, val, payoutForm.bank_name);
                      } else {
                        setVerifiedName('');
                        setVerifyError('');
                      }
                    }}
                    className="flex-1 px-3.5 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-white font-mono focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="button"
                    disabled={verifyingAccount || !payoutForm.bank_code || payoutForm.account_number.length !== 10}
                    onClick={() => handleVerifyAccount()}
                    className="px-3.5 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono font-bold text-zinc-200 rounded-xl disabled:opacity-40"
                  >
                    {verifyingAccount ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify'}
                  </button>
                </div>

                {verifiedName && (
                  <p className="mt-2 text-xs font-mono text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{verifiedName}</span>
                  </p>
                )}
                {verifyError && (
                  <p className="mt-2 text-xs font-mono text-rose-400">{verifyError}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                  Amount (NGN)
                </label>
                <input
                  type="number"
                  min={100}
                  step="any"
                  required
                  placeholder="e.g. 18000"
                  value={payoutForm.amount}
                  onChange={(e) => setPayoutForm((prev) => ({ ...prev, amount: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                  Narration
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2DAWN Payout - Event Name"
                  value={payoutForm.narration}
                  onChange={(e) => setPayoutForm((prev) => ({ ...prev, narration: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPayoutModalOpen(false)}
                  className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-xl text-xs font-bold font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingPayout || !verifiedName}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7c3aed] hover:bg-[#6d28d9] text-white rounded-xl text-xs font-bold uppercase tracking-wider disabled:opacity-40"
                >
                  {sendingPayout ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Payout</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminWithdrawals;
