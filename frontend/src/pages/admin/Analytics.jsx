import { useEffect, useState } from 'react';
import api from '../../services/api';
import { BarChart3, TrendingUp, DollarSign, Ticket, ShoppingBag, Activity, ShieldCheck, Sparkles } from 'lucide-react';

function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const dashboardRes = await api.get('/ucc/dashboard');
      const eventsRes = await api.get('/ucc/events/list');
      
      const stats = dashboardRes.data?.stats || {};
      const events = eventsRes.data?.events || [];

      setData({
        stats,
        events,
      });
      setLoading(false);
    } catch (err) {
      console.error('Failed to load analytics data', err);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-4">
        <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">Calculating Conversion Telemetry...</p>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return `₦${((amount || 0) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;
  };

  const avgOrderValue = data.stats.orders_total > 0 
    ? data.stats.revenue_total / data.stats.orders_total 
    : 0;

  const avgTicketsPerOrder = data.stats.orders_total > 0 
    ? (data.stats.tickets_total / data.stats.orders_total).toFixed(1) 
    : 0;

  const totalAttempts = (data.stats.orders_total || 0) + (data.stats.payments_failed || 0);
  const successPct = totalAttempts > 0 ? Math.round((data.stats.orders_total / totalAttempts) * 100) : 0;

  const funnelItems = [
    { name: 'Checkout Sessions Initiated', count: totalAttempts, percentage: 100, icon: ShoppingBag, color: 'from-blue-600 to-cyan-500' },
    { name: 'Settled & Verified Payments', count: data.stats.orders_total || 0, percentage: successPct, icon: DollarSign, color: 'from-purple-600 to-emerald-500' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold tracking-widest uppercase mb-2">
            <Activity className="w-3 h-3 text-purple-400" />
            <span>// CONVERSION TELEMETRY</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Analytics &amp; Funnel Hub
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Conversion velocity, average order values, and stage performance metrics
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-7 flex items-center gap-4 shadow-xl hover:border-purple-500/40 transition-all">
          <div className="p-4 bg-purple-500/10 text-purple-400 rounded-2xl border border-purple-500/20 shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">Average Order Basket</p>
            <p className="text-2xl sm:text-3xl font-black text-white mt-1 font-mono tracking-tight">{formatCurrency(avgOrderValue)}</p>
            <p className="text-[10px] font-mono text-zinc-500 mt-0.5">Calculated across verified tickets</p>
          </div>
        </div>

        <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-7 flex items-center gap-4 shadow-xl hover:border-emerald-500/40 transition-all">
          <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20 shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">Passes Per Checkout</p>
            <p className="text-2xl sm:text-3xl font-black text-white mt-1 font-mono tracking-tight">{avgTicketsPerOrder}</p>
            <p className="text-[10px] font-mono text-zinc-500 mt-0.5">Average ticket quantity per cart</p>
          </div>
        </div>
      </div>

      {/* Sales Funnel Visualizer */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-800/80">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Customer Checkout Funnel</h2>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">// GATEWAY CONVERSION SUCCESS</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold">
            {successPct}% Conversion
          </span>
        </div>

        <div className="space-y-6">
          {funnelItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2 text-zinc-300">
                    <Icon className="w-4 h-4 text-purple-400" />
                    <span className="font-semibold text-xs sm:text-sm">{item.name}</span>
                  </div>
                  <div className="font-mono font-bold text-white text-xs sm:text-sm">
                    {item.count.toLocaleString()} <span className="text-zinc-500 text-xs font-normal">({item.percentage}%)</span>
                  </div>
                </div>
                <div className="h-3 w-full bg-zinc-900 border border-zinc-800 rounded-full overflow-hidden p-0.5">
                  <div className={`h-full bg-gradient-to-r ${item.color} rounded-full transition-all duration-500`} style={{ width: `${item.percentage}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Events Performance Table */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-800/80">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Event Performance Telemetry</h2>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">// REVENUE BY STAGE &amp; PRODUCTION</p>
          </div>
        </div>

        {/* Mobile Stacked Event Performance Cards (< md) */}
        <div className="space-y-3 md:hidden">
          {data.events.length > 0 ? (
            data.events.map((event, idx) => (
              <div key={idx} className="p-4 bg-black/60 border border-zinc-800/90 rounded-2xl space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-white text-sm">{event.title}</div>
                  <div className="text-emerald-400 font-mono font-black text-sm shrink-0">
                    {formatCurrency(event.revenue || 0)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-400 pt-2 border-t border-zinc-900">
                  <span>📍 {event.venue || 'TBA'}</span>
                  <span>Sold: <strong className="text-white">{event.tickets_sold || 0}</strong> / {event.capacity || '∞'}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10 text-zinc-600 font-mono text-xs">
              // NO PRODUCTION METRICS RECORDED
            </div>
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-400 border-collapse">
            <thead>
              <tr className="border-b border-zinc-800/80 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">
                <th className="pb-4 pr-4">Event Title</th>
                <th className="pb-4 px-4">Stage / Venue</th>
                <th className="pb-4 px-4">Capacity</th>
                <th className="pb-4 px-4">Tickets Issued</th>
                <th className="pb-4 pl-4 text-right font-semibold text-white">Gross Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {data.events.length > 0 ? (
                data.events.map((event, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="py-4 pr-4 text-white font-bold group-hover:text-purple-300 transition-colors">
                      {event.title}
                    </td>
                    <td className="py-4 px-4 text-xs font-mono text-zinc-400">{event.venue || 'TBA'}</td>
                    <td className="py-4 px-4 text-xs font-mono text-zinc-400">{event.capacity || 'Unlimited'}</td>
                    <td className="py-4 px-4 text-xs font-mono text-white font-bold">{event.tickets_sold || 0}</td>
                    <td className="py-4 pl-4 text-right text-emerald-400 font-mono font-black">
                      {formatCurrency(event.revenue || 0)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center py-12 text-zinc-600 font-mono text-xs">
                    // NO PRODUCTION METRICS RECORDED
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

export default AdminAnalytics;

