import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { Search, Users, ShoppingBag, Mail, Phone, Calendar, ArrowRight, X, ExternalLink } from 'lucide-react';
import TablePagination from '../../components/admin/TablePagination';
import BookingDetailModal from '../../components/admin/BookingDetailModal';

const ROLE_TABS = [
  { key: 'all', label: 'All Users' },
  { key: 'customer', label: 'Customers' },
  { key: 'organizer', label: 'Organizers' },
  { key: 'admin', label: 'Admins' },
];

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [counts, setCounts] = useState({ all: 0, customers: 0, organizers: 0, admins: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeRole, setActiveRole] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const PAGE_SIZE = 15;

  // Customer detail modal
  const [selectedCustomerEmail, setSelectedCustomerEmail] = useState(null);
  const [customerDetail, setCustomerDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedOrderRef, setSelectedOrderRef] = useState(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('role', activeRole);
      params.set('page', String(currentPage));
      params.set('pageSize', String(PAGE_SIZE));
      if (appliedSearch) {
        params.set('search', appliedSearch);
      }

      const res = await api.get(`/ucc/customers?${params.toString()}`);
      if (res.data?.ok) {
        setCustomers(res.data.customers || []);
        setCounts(res.data.counts || { all: 0, customers: 0, organizers: 0, admins: 0 });
        setMeta(res.data.meta || { total: 0, totalPages: 1 });
      } else {
        setError('Failed to load customers');
      }
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Error loading customers');
    } finally {
      setLoading(false);
    }
  }, [activeRole, appliedSearch, currentPage]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setAppliedSearch('');
    setCurrentPage(1);
  };

  const openCustomerProfile = async (email) => {
    setSelectedCustomerEmail(email);
    setLoadingDetail(true);
    try {
      const res = await api.get(`/ucc/customers/${encodeURIComponent(email)}`);
      if (res.data?.ok) {
        setCustomerDetail(res.data.customer);
      }
    } catch (err) {
      console.error('Failed to load customer profile', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const closeCustomerProfile = () => {
    setSelectedCustomerEmail(null);
    setCustomerDetail(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Customer &amp; Attendee Directory
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Registered customer accounts, organizers, and ticket buyers
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-4 py-2">
            <p className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Total Accounts</p>
            <p className="text-base font-black text-white font-mono">{counts.all.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Role Tabs & Search Filter */}
      <div className="bg-zinc-950/80 border border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        {/* Role Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {ROLE_TABS.map((tab) => {
            let countLabel = '';
            if (tab.key === 'all') countLabel = counts.all;
            if (tab.key === 'customer') countLabel = counts.customers;
            if (tab.key === 'organizer') countLabel = counts.organizers;
            if (tab.key === 'admin') countLabel = counts.admins;

            const isActive = activeRole === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveRole(tab.key);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition shrink-0 ${
                  isActive
                    ? 'bg-[#7c3aed] text-white shadow-md shadow-purple-900/40'
                    : 'bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                {tab.label} {countLabel !== undefined && `(${countLabel})`}
              </button>
            );
          })}
        </div>

        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, email, or phone..."
              className="w-full pl-10 pr-3 py-2.5 bg-black/60 border border-zinc-800 rounded-xl text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-white text-xs font-mono font-bold rounded-xl transition"
          >
            Search
          </button>
          {appliedSearch && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="p-2.5 bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white rounded-xl transition"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs sm:text-sm">
          {error}
        </div>
      )}

      {/* Directory Table */}
      <div className="bg-zinc-950/80 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/50 text-[11px] font-bold uppercase tracking-wider text-zinc-400 font-mono">
                <th className="py-3.5 px-4 sm:px-6">Customer / User</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4 text-right">Bookings</th>
                <th className="py-3.5 px-4 text-right">Total Spent</th>
                <th className="py-3.5 px-4 text-right sm:pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="py-4 px-6">
                      <div className="h-6 bg-zinc-900 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : customers.length > 0 ? (
                customers.map((c, idx) => {
                  const roleStr = (c.role || (c.is_organizer ? 'ORGANIZER' : 'CUSTOMER')).toUpperCase();
                  const isOrg = roleStr === 'ORGANIZER';
                  const isAdmin = roleStr === 'ADMIN' || roleStr === 'SUPER_ADMIN';

                  return (
                    <tr 
                      key={c.email || idx} 
                      className="hover:bg-zinc-900/40 transition group cursor-pointer"
                      onClick={() => openCustomerProfile(c.email)}
                    >
                      <td className="py-4 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-purple-950/60 border border-purple-800/40 text-purple-300 font-bold font-mono text-xs flex items-center justify-center shrink-0">
                            {(c.name || c.email || 'U').substring(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors truncate">
                              {c.name || 'Anonymous User'}
                            </p>
                            <p className="text-xs text-zinc-400 font-mono truncate">
                              {c.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <p className="text-xs text-zinc-300 font-mono">
                          {c.phone || 'No phone'}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase border ${
                          isAdmin 
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                            : isOrg 
                            ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                            : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                        }`}>
                          {roleStr}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <span className="text-xs font-mono font-bold text-white">
                          {Number(c.orders_count || 0)} orders
                        </span>
                        {c.tickets_count > 0 && (
                          <p className="text-[10px] font-mono text-zinc-500">
                            {c.tickets_count} tickets
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4 text-right font-mono">
                        <span className="text-xs font-bold text-emerald-400">
                          ₦{((c.total_spent || 0) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                        </span>
                      </td>

                      <td className="py-4 px-4 sm:pr-6 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCustomerProfile(c.email);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-purple-500/50 text-zinc-300 hover:text-white text-xs font-mono font-bold transition"
                        >
                          <span>Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-zinc-500 font-mono text-xs">
                    <Users className="w-10 h-10 mx-auto text-zinc-600 mb-2" />
                    No customer accounts found matching your query
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {meta.totalPages > 1 && (
          <div className="p-4 border-t border-zinc-800">
            <TablePagination
              page={currentPage}
              totalPages={meta.totalPages}
              total={meta.total}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
              itemLabel="accounts"
            />
          </div>
        )}
      </div>

      {/* Customer Detail Drawer / Modal */}
      {selectedCustomerEmail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-950/60 border border-purple-800/40 text-purple-300 font-bold font-mono text-sm flex items-center justify-center">
                  {(customerDetail?.name || selectedCustomerEmail).substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    {customerDetail?.name || 'Customer Profile'}
                  </h3>
                  <p className="text-xs text-zinc-400 font-mono">{selectedCustomerEmail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCustomerProfile}
                className="p-2 text-zinc-400 hover:text-white rounded-xl bg-zinc-900/80 border border-zinc-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
              {loadingDetail ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-3">
                  <div className="w-7 h-7 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
                  <p className="text-xs font-mono text-zinc-500">Loading customer history...</p>
                </div>
              ) : customerDetail ? (
                <>
                  {/* Summary Metric Strip */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3.5 bg-black/60 border border-zinc-800 rounded-2xl">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Total Orders</p>
                      <p className="text-base font-black text-white font-mono mt-1">{customerDetail.orders_count}</p>
                    </div>
                    <div className="p-3.5 bg-black/60 border border-zinc-800 rounded-2xl">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Tickets Bought</p>
                      <p className="text-base font-black text-purple-400 font-mono mt-1">{customerDetail.tickets_count}</p>
                    </div>
                    <div className="p-3.5 bg-black/60 border border-zinc-800 rounded-2xl">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Total Spent</p>
                      <p className="text-base font-black text-emerald-400 font-mono mt-1">
                        ₦{((customerDetail.total_spent || 0) / 100).toLocaleString('en-NG')}
                      </p>
                    </div>
                  </div>

                  {/* Customer Information */}
                  <div className="bg-black/40 border border-zinc-800/80 rounded-2xl p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-zinc-900">
                      <span className="text-zinc-500 font-mono">Account Type</span>
                      <span className="text-zinc-200 font-bold font-mono">{customerDetail.role}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-zinc-900">
                      <span className="text-zinc-500 font-mono">Phone Number</span>
                      <span className="text-zinc-200 font-mono">{customerDetail.phone || 'None provided'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-zinc-900">
                      <span className="text-zinc-500 font-mono">Username</span>
                      <span className="text-zinc-200 font-mono">@{customerDetail.username || 'n/a'}</span>
                    </div>
                    {customerDetail.registered_at && (
                      <div className="flex justify-between py-1">
                        <span className="text-zinc-500 font-mono">Joined 2DAWN</span>
                        <span className="text-zinc-300 font-mono">
                          {new Date(customerDetail.registered_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Bookings & Orders History */}
                  <div>
                    <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400 mb-3">
                      Orders &amp; Bookings ({customerDetail.orders?.length || 0})
                    </h4>

                    {customerDetail.orders && customerDetail.orders.length > 0 ? (
                      <div className="space-y-2.5">
                        {customerDetail.orders.map((o) => {
                          const isPaid = o.status === 'paid' || o.status === 'used';
                          return (
                            <div
                              key={o.id}
                              onClick={() => setSelectedOrderRef(o.paystack_reference || o.id)}
                              className="p-3.5 bg-black/60 border border-zinc-800 hover:border-purple-500/50 rounded-2xl flex items-center justify-between gap-3 transition cursor-pointer group"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors truncate">
                                    {o.event_title || 'Direct Booking'}
                                  </p>
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase ${
                                    isPaid ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                                  }`}>
                                    {o.status}
                                  </span>
                                </div>
                                <p className="text-[11px] text-zinc-400 font-mono mt-0.5 truncate">
                                  Ref: {o.paystack_reference} • {o.ticket_type} (x{o.quantity})
                                </p>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-xs font-black text-white font-mono">
                                  ₦{((o.amount || 0) / 100).toLocaleString('en-NG')}
                                </p>
                                <p className="text-[10px] text-purple-400 font-mono flex items-center justify-end gap-1 mt-0.5 group-hover:underline">
                                  <span>Inspect</span>
                                  <ExternalLink className="w-3 h-3" />
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-500 font-mono py-4 text-center">
                        No orders recorded for this customer
                      </p>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Booking Detail Modal (Inspect Order) */}
      {selectedOrderRef && (
        <BookingDetailModal
          orderId={selectedOrderRef}
          onClose={() => setSelectedOrderRef(null)}
          onUpdated={() => {
            if (selectedCustomerEmail) openCustomerProfile(selectedCustomerEmail);
          }}
        />
      )}
    </div>
  );
}
