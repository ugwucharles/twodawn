import { useState, useEffect } from 'react';
import api from '../../services/api';
import { DollarSign, Landmark, Check, X, Calendar, Clock } from 'lucide-react';

function AdminWithdrawals() {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState(null);

  useEffect(() => {
    fetchWithdrawals();
  }, []);

  const fetchWithdrawals = async () => {
    try {
      const response = await api.get('/ucc/withdrawals');
      setWithdrawals(response.data.withdrawals || []);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load withdrawals', err);
      setLoading(false);
    }
  };

  const handleAction = async (id, action) => {
    setActioningId(id);
    try {
      await api.patch(`/ucc/withdrawals/${id}/${action}`);
      await fetchWithdrawals();
    } catch (err) {
      console.error(`Failed to ${action} withdrawal request`, err);
      alert(`Failed to ${action} request`);
    } finally {
      setActioningId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-4">
        <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">Fetching Payout Queue...</p>
      </div>
    );
  }

  const pendingCount = withdrawals.filter(w => w.status === 'pending').length;
  const pendingAmount = withdrawals
    .filter(w => w.status === 'pending')
    .reduce((acc, w) => acc + (w.amount || 0), 0);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold tracking-widest uppercase mb-2">
            <Landmark className="w-3 h-3 text-purple-400" />
            <span>// SETTLEMENT DESK</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Withdrawal Approvals
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Review, verify, and authorize bank payout requests from event promoters
          </p>
        </div>

        <div className="bg-zinc-950/80 border border-zinc-800 rounded-2xl px-5 py-3 flex items-center gap-3 self-start sm:self-auto">
          <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Pending Approval ({pendingCount})</p>
            <p className="text-base font-black text-white font-mono">
              ₦{(pendingAmount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {/* Withdrawals Container */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-4 sm:p-8 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-zinc-800/80">
          <h2 className="text-sm sm:text-base font-bold text-white font-mono uppercase tracking-wider">
            Payout Queue ({withdrawals.length})
          </h2>
        </div>

        {/* Mobile Stacked Cards (< md) */}
        <div className="space-y-3 md:hidden">
          {withdrawals.length > 0 ? (
            withdrawals.map((w) => (
              <div key={w.id} className="p-4 bg-black/60 border border-zinc-800/90 rounded-2xl space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-purple-950/60 border border-purple-800/50 text-purple-300 flex items-center justify-center font-bold text-xs shrink-0">
                      {w.organizer_name?.slice(0, 2).toUpperCase() || 'OG'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{w.organizer_name || 'Organizer Host'}</p>
                      <p className="text-xs text-zinc-500 font-mono truncate">{w.organizer_email}</p>
                    </div>
                  </div>
                  <span className="font-black text-sm text-emerald-400 font-mono shrink-0">
                    ₦{(w.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80 text-xs space-y-1">
                  <p className="font-bold text-white">{w.account_name}</p>
                  <p className="text-zinc-400 font-mono">
                    {w.account_number} · <strong className="text-zinc-300">{w.bank_name}</strong>
                  </p>
                  <p className="text-[11px] text-zinc-500 font-mono pt-1">
                    {new Date(w.created_at).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>

                {w.status === 'pending' ? (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => handleAction(w.id, 'approve')}
                      disabled={actioningId !== null}
                      className="flex items-center justify-center gap-1.5 py-2.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/30 rounded-xl text-xs font-bold font-mono transition-all disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleAction(w.id, 'reject')}
                      disabled={actioningId !== null}
                      className="flex items-center justify-center gap-1.5 py-2.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/30 rounded-xl text-xs font-bold font-mono transition-all disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                      w.status === 'approved'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    }`}>
                      {w.status}
                    </span>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-14">
              <DollarSign className="w-10 h-10 mx-auto text-zinc-600 mb-2" />
              <p className="text-zinc-500 font-mono text-xs">No withdrawal requests recorded</p>
            </div>
          )}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800/80 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">
                <th className="pb-4 pr-4">Promoter Host</th>
                <th className="pb-4 px-4">Beneficiary Bank Account</th>
                <th className="pb-4 px-4">Disbursement Amount</th>
                <th className="pb-4 px-4">Requested At</th>
                <th className="pb-4 pl-4 text-right">Review Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {withdrawals.length > 0 ? (
                withdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="py-5 pr-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-2xl bg-purple-950/60 border border-purple-800/50 text-purple-300 flex items-center justify-center font-bold text-xs shrink-0">
                          {w.organizer_name?.slice(0, 2).toUpperCase() || 'OG'}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
                            {w.organizer_name || 'Organizer Host'}
                          </p>
                          <p className="text-xs text-zinc-500 font-mono mt-0.5">{w.organizer_email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-5 px-4">
                      <div className="flex items-start space-x-2">
                        <Landmark className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
                        <div className="text-xs">
                          <p className="font-bold text-white">{w.account_name}</p>
                          <p className="text-zinc-400 font-mono mt-0.5 tracking-tight">
                            {w.account_number} · <strong className="text-zinc-300">{w.bank_name}</strong>
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-5 px-4">
                      <span className="font-black text-sm text-emerald-400 font-mono">
                        ₦{(w.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </td>

                    <td className="py-5 px-4 text-xs text-zinc-400 font-mono">
                      <div className="flex items-center space-x-1.5">
                        <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                        <span>
                          {new Date(w.created_at).toLocaleDateString('en-GB', { 
                            day: 'numeric', 
                            month: 'short', 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                      </div>
                    </td>

                    <td className="py-5 pl-4 text-right">
                      {w.status === 'pending' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handleAction(w.id, 'approve')}
                            disabled={actioningId !== null}
                            className="inline-flex items-center space-x-1 px-3.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/30 rounded-xl text-xs font-bold font-mono transition-all disabled:opacity-50 shadow-sm"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => handleAction(w.id, 'reject')}
                            disabled={actioningId !== null}
                            className="inline-flex items-center space-x-1 px-3.5 py-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/30 rounded-xl text-xs font-bold font-mono transition-all disabled:opacity-50 shadow-sm"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                          w.status === 'approved' 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                        }`}>
                          {w.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center py-20">
                    <DollarSign className="w-12 h-12 mx-auto text-zinc-600 mb-3" />
                    <p className="text-zinc-500 font-mono text-xs">No withdrawal requests recorded</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminWithdrawals;
