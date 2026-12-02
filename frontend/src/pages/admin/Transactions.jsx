import { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import { DollarSign, Search, Copy, Check, ArrowDownLeft, AlertCircle, Eye } from 'lucide-react';
import TablePagination from '../../components/admin/TablePagination';
import BookingDetailModal from '../../components/admin/BookingDetailModal';

function AdminTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [copiedRef, setCopiedRef] = useState(null);
  const [selectedOrderRef, setSelectedOrderRef] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await api.get('/ucc/transactions');
      setTransactions(response.data.transactions || []);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load transactions', err);
      setLoading(false);
    }
  };

  const handleCopy = (ref) => {
    navigator.clipboard.writeText(ref);
    setCopiedRef(ref);
    setTimeout(() => setCopiedRef(null), 2000);
  };

  const getEffectiveStatus = (txn) => {
    if (txn.display_status) return txn.display_status;
    if (txn.status === 'paid' || txn.status === 'used') return 'paid';
    return 'failed';
  };

  const getFailureReason = (txn) => {
    if (txn.failure_reason) return txn.failure_reason;
    if (txn.status === 'pending') return 'No payment made — checkout abandoned before completion';
    if (txn.status === 'failed') return 'Payment declined or failed gateway verification';
    return null;
  };

  const getProviderLabel = (txn) => {
    const provider = String(txn.payment_provider || '').toLowerCase();
    const ref = String(txn.paystack_reference || '');
    if (provider === 'flutterwave' || ref.startsWith('FLW_')) return 'Flutterwave';
    if (provider === 'monnify' || ref.startsWith('MNF_')) return 'Monnify';
    if (provider === 'paystack' || ref.startsWith('PA_')) return 'Paystack';
    return 'Flutterwave';
  };

  const filtered = useMemo(() => {
    return transactions.filter(txn => {
      const matchesSearch = 
        (txn.paystack_reference && txn.paystack_reference.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (txn.event_title && txn.event_title.toLowerCase().includes(searchTerm.toLowerCase()));
      const effective = getEffectiveStatus(txn);
      const matchesStatus = statusFilter === 'all' || effective === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [transactions, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-4">
        <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">Loading transactions...</p>
      </div>
    );
  }

  const totalVolume = transactions
    .filter(t => t.status === 'paid' || t.status === 'used')
    .reduce((acc, t) => acc + (t.amount || 0), 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Transactions
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            All ticket purchases and payment records
          </p>
        </div>

        <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-4 py-2.5 flex items-center gap-3 self-start sm:self-auto">
          <div>
            <p className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Total Sales</p>
            <p className="text-base font-black text-emerald-400 font-mono">
              ₦{((totalVolume) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search by reference or event title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3.5 bg-zinc-950/80 backdrop-blur-xl border border-zinc-800 rounded-2xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {['all', 'paid', 'failed'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-3 rounded-2xl text-xs font-mono font-bold uppercase tracking-wider transition-all shrink-0 ${
                statusFilter === status
                  ? 'bg-[#7c3aed] text-white shadow-lg shadow-purple-900/40'
                  : 'bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Table Panel */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-800/80">
          <h2 className="text-base font-bold text-white font-mono uppercase tracking-wider">
            All Transactions ({filtered.length})
          </h2>
        </div>

        <div className="space-y-3">
          {paginated.length > 0 ? (
            paginated.map((txn, index) => {
              const effectiveStatus = getEffectiveStatus(txn);
              const isPaid = effectiveStatus === 'paid';
              const failureReason = !isPaid ? getFailureReason(txn) : null;
              return (
                <div 
                  key={txn.id || index} 
                  onClick={() => setSelectedOrderRef(txn.paystack_reference || txn.id)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 bg-black/60 border border-zinc-800/90 rounded-2xl gap-3 hover:border-purple-500/40 transition-all group cursor-pointer"
                >
                  <div className="flex items-start gap-3.5">
                    <div className={`p-2.5 rounded-xl border mt-0.5 shrink-0 ${
                      isPaid 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                      {isPaid ? <ArrowDownLeft className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold font-mono text-white tracking-tight truncate group-hover:text-purple-300 transition-colors">
                          {txn.paystack_reference}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopy(txn.paystack_reference);
                          }}
                          className="p-1 text-zinc-500 hover:text-zinc-300 rounded transition"
                          title="Copy reference"
                        >
                          {copiedRef === txn.paystack_reference ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5 line-clamp-1">
                        {txn.event_title || 'Direct Checkout'}
                      </p>
                      {failureReason && (
                        <p className="text-[11px] font-mono text-rose-400/90 mt-1">
                          Reason: {failureReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 self-end sm:self-center border-t sm:border-t-0 pt-2 sm:pt-0 border-zinc-900 w-full sm:w-auto">
                    <div className="text-left sm:text-right">
                      <p className="text-base font-black text-white font-mono">
                        ₦{((txn.amount || 0) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-[10px] font-mono text-zinc-500">
                        {isPaid ? `Paid via ${getProviderLabel(txn)}` : 'Failed Payment'}
                      </p>
                    </div>

                    <span className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border shrink-0 ${
                      isPaid
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    }`}>
                      {isPaid ? 'paid' : 'failed'}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedOrderRef(txn.paystack_reference || txn.id);
                      }}
                      className="hidden sm:inline-flex items-center justify-center p-2 rounded-xl bg-zinc-900/80 border border-zinc-800 text-zinc-400 group-hover:text-white group-hover:border-purple-500/40 transition"
                      title="View details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-16">
              <DollarSign className="w-12 h-12 mx-auto text-zinc-600 mb-3" />
              <p className="text-zinc-500 font-mono text-xs">No transactions found</p>
            </div>
          )}
        </div>

        {filtered.length > PAGE_SIZE && (
          <div className="mt-6">
            <TablePagination
              page={safePage}
              totalPages={totalPages}
              total={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
              itemLabel="transactions"
            />
          </div>
        )}
      </div>

      {selectedOrderRef && (
        <BookingDetailModal
          orderId={selectedOrderRef}
          onClose={() => setSelectedOrderRef(null)}
          onUpdated={fetchTransactions}
        />
      )}
    </div>
  );
}

export default AdminTransactions;

