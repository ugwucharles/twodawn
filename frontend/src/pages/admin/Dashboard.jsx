import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { 
  DollarSign, 
  Ticket, 
  Users, 
  Database, 
  AlertCircle, 
  Landmark, 
  TrendingUp, 
  Calendar
} from 'lucide-react';

function CustomAreaChart({ labels = [], data = [], color = 'purple', type = 'number' }) {
  if (!labels.length || !data.length) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-500 font-mono text-xs">
        No sales data recorded yet
      </div>
    );
  }

  const maxVal = Math.max(...data, 1);
  const chartHeight = 200;
  const chartWidth = 520;
  const paddingLeft = 60;
  const paddingRight = 15;
  const paddingTop = 20;
  const paddingBottom = 30;

  const graphWidth = chartWidth - paddingLeft - paddingRight;
  const graphHeight = chartHeight - paddingTop - paddingBottom;

  const points = data.map((val, idx) => {
    const x = paddingLeft + (idx / Math.max(data.length - 1, 1)) * graphWidth;
    const y = paddingTop + graphHeight - (val / maxVal) * graphHeight;
    return { x, y, value: val };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = points.length ? `${linePath} L ${points[points.length - 1].x} ${paddingTop + graphHeight} L ${points[0].x} ${paddingTop + graphHeight} Z` : '';

  const yGridLines = Array.from({ length: 4 }).map((_, idx) => {
    const yVal = (maxVal / 3) * idx;
    const y = paddingTop + graphHeight - (idx / 3) * graphHeight;
    return { y, value: yVal };
  });

  const strokeColor = color === 'purple' ? '#a855f7' : '#3b82f6';
  const fillColor = color === 'purple' ? 'url(#purple-grad)' : 'url(#blue-grad)';

  return (
    <div className="w-full h-full flex items-center justify-center p-2">
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id="purple-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="blue-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {yGridLines.map((grid, idx) => (
          <g key={idx}>
            <line
              x1={paddingLeft}
              y1={grid.y}
              x2={chartWidth - paddingRight}
              y2={grid.y}
              stroke="#27272a"
              strokeDasharray="4 4"
            />
            <text
              x={paddingLeft - 8}
              y={grid.y + 3}
              fill="#71717a"
              fontSize="9"
              fontFamily="monospace"
              textAnchor="end"
            >
              {type === 'currency'
                ? `₦${(grid.value / 100).toLocaleString('en-US', { maximumFractionDigits: 0 })}`
                : grid.value.toFixed(0)}
            </text>
          </g>
        ))}

        {areaPath && <path d={areaPath} fill={fillColor} />}

        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((p, idx) => (
          <g key={idx} className="group cursor-pointer">
            <circle
              cx={p.x}
              cy={p.y}
              r="4"
              fill="#09090b"
              stroke={strokeColor}
              strokeWidth="2.5"
            />
            <circle
              cx={p.x}
              cy={p.y}
              r="10"
              fill={strokeColor}
              fillOpacity="0"
              className="hover:fill-opacity-25 transition-all duration-200"
            />
            <title>
              {labels[idx]}: {type === 'currency' ? `₦${(p.value / 100).toLocaleString()}` : p.value}
            </title>
          </g>
        ))}

        {labels.map((label, idx) => {
          if (idx % 3 !== 0 && idx !== labels.length - 1) return null;
          const x = paddingLeft + (idx / Math.max(labels.length - 1, 1)) * graphWidth;
          return (
            <text
              key={idx}
              x={x}
              y={chartHeight - 6}
              fill="#71717a"
              fontSize="9"
              fontFamily="monospace"
              textAnchor="middle"
            >
              {label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.get('/ucc/dashboard');
      setStats(response.data);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load dashboard', err);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-4">
        <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">Loading dashboard...</p>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return `₦${((amount || 0) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const statCards = [
    {
      title: 'Total Ticket Sales',
      subtitle: 'Total sales processed',
      value: formatCurrency(stats?.stats?.revenue_total || 0),
      icon: DollarSign,
      href: '/ucc/transactions',
      feature: true,
    },
    {
      title: 'Platform Earnings',
      subtitle: 'Platform fees collected',
      value: formatCurrency(stats?.stats?.twodawn_earnings_total || 0),
      icon: Landmark,
      href: '/ucc/transactions',
    },
    {
      title: 'Sales Today',
      subtitle: 'Last 24 hours',
      value: formatCurrency(stats?.stats?.revenue_today || 0),
      icon: TrendingUp,
      href: '/ucc/transactions',
    },
    {
      title: 'Earnings Today',
      subtitle: 'Platform fees today',
      value: formatCurrency(stats?.stats?.twodawn_earnings_today || 0),
      icon: Landmark,
      href: '/ucc/transactions',
    },
    {
      title: 'Total Tickets Sold',
      subtitle: 'All tickets issued',
      value: (stats?.stats?.tickets_total || 0).toLocaleString(),
      icon: Ticket,
      href: '/ucc/events',
    },
    {
      title: 'Tickets Sold Today',
      subtitle: 'Tickets in last 24h',
      value: (stats?.stats?.tickets_today || 0).toLocaleString(),
      icon: Ticket,
      href: '/ucc/events',
    },
    {
      title: 'Active Organizers',
      subtitle: 'Registered organizers',
      value: (stats?.stats?.organizers_total || 0).toLocaleString(),
      icon: Users,
      href: '/ucc/organizers',
    },
    {
      title: 'Failed Payments',
      subtitle: 'Unsuccessful checkouts',
      value: (stats?.stats?.payments_failed || 0).toLocaleString(),
      icon: AlertCircle,
      href: '/ucc/transactions',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Header (matches JMB clean header layout) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Dashboard
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Real-time overview of ticket sales and platform activity
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/ucc/transactions"
            className="px-4 py-2.5 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-purple-900/40"
          >
            View Transactions
          </Link>
        </div>
      </div>

      {/* JMB-Style KPI Stat Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Link
              key={index}
              to={stat.href}
              className={`group rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all ${
                stat.feature
                  ? 'bg-purple-950/30 border-purple-500/40 text-white hover:border-purple-500/70 shadow-lg shadow-purple-950/40'
                  : 'bg-zinc-950/80 border-zinc-800 text-white hover:border-zinc-700 shadow-xl'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider truncate ${
                  stat.feature ? 'text-purple-300' : 'text-zinc-400'
                }`}>
                  {stat.title}
                </span>
                <span className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl grid place-items-center shrink-0 transition-transform group-hover:scale-105 ${
                  stat.feature
                    ? 'bg-[#7c3aed] text-white'
                    : 'bg-zinc-900 border border-zinc-800 text-purple-400'
                }`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div>
                <p className="text-lg sm:text-2xl lg:text-3xl font-black text-white font-mono tracking-tight truncate">
                  {stat.value}
                </p>
                <p className="text-[10px] sm:text-[11px] text-zinc-500 mt-1 font-mono truncate">
                  {stat.subtitle}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart Card */}
        <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-7 shadow-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-800/80">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Ticket Sales Revenue
              </h2>
              <p className="text-xs text-zinc-400 font-mono mt-0.5">
                Last 30 days
              </p>
            </div>
            <div className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold">
              REAL-TIME
            </div>
          </div>
          <div className="h-64 flex items-center justify-center">
            <CustomAreaChart
              labels={stats?.chart?.labels || []}
              data={stats?.chart?.revenue || []}
              color="purple"
              type="currency"
            />
          </div>
        </div>

        {/* Ticket Volume Chart Card */}
        <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-7 shadow-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-800/80">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Tickets Sold
              </h2>
              <p className="text-xs text-zinc-400 font-mono mt-0.5">
                Daily ticket sales
              </p>
            </div>
            <div className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-[10px] font-mono font-bold">
              CONFIRMED
            </div>
          </div>
          <div className="h-64 flex items-center justify-center">
            <CustomAreaChart
              labels={stats?.chart?.labels || []}
              data={stats?.chart?.tickets || []}
              color="blue"
              type="number"
            />
          </div>
        </div>
      </div>

      {/* Upcoming Events Feed */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-800/80">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
              Upcoming Events
            </h2>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">
              Scheduled events
            </p>
          </div>
          <Link 
            to="/events" 
            target="_blank"
            className="text-xs font-mono font-bold text-purple-400 hover:text-purple-300 underline"
          >
            View All Events →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats?.upcoming?.length > 0 ? (
            stats.upcoming.map((event, index) => (
              <div
                key={index}
                className="p-5 bg-black/60 border border-zinc-800/90 rounded-2xl hover:border-purple-500/40 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono font-bold text-purple-400 bg-purple-950/40 px-2 py-0.5 rounded-full border border-purple-800/40">
                      ID #{event.id}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {new Date(event.starts_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-white group-hover:text-purple-300 transition-colors line-clamp-1">
                    {event.title}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 line-clamp-1">
                    📍 {event.venue || 'Venue pending'}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full py-12 text-center text-zinc-500 font-mono text-xs">
              No upcoming events scheduled
            </div>
          )}
        </div>
      </div>

      {/* Operational Quick Launcher */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <h2 className="text-base sm:text-lg font-bold text-white mb-4 tracking-tight">
          Quick Links
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/ucc/organizers"
            className="flex items-center space-x-3.5 p-4 bg-zinc-900/60 border border-zinc-800 hover:border-purple-500/50 rounded-2xl transition-all group"
          >
            <div className="w-9 h-9 rounded-xl grid place-items-center bg-zinc-900 border border-zinc-800 text-purple-400 group-hover:scale-105 transition-transform">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">Organizers</p>
              <p className="text-[10px] text-zinc-500 font-mono">Manage accounts</p>
            </div>
          </Link>

          <Link
            to="/ucc/transactions"
            className="flex items-center space-x-3.5 p-4 bg-zinc-900/60 border border-zinc-800 hover:border-purple-500/50 rounded-2xl transition-all group"
          >
            <div className="w-9 h-9 rounded-xl grid place-items-center bg-zinc-900 border border-zinc-800 text-purple-400 group-hover:scale-105 transition-transform">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">Transactions</p>
              <p className="text-[10px] text-zinc-500 font-mono">Payment records</p>
            </div>
          </Link>

          <Link
            to="/ucc/withdrawals"
            className="flex items-center space-x-3.5 p-4 bg-zinc-900/60 border border-zinc-800 hover:border-purple-500/50 rounded-2xl transition-all group"
          >
            <div className="w-9 h-9 rounded-xl grid place-items-center bg-zinc-900 border border-zinc-800 text-purple-400 group-hover:scale-105 transition-transform">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">Payouts &amp; Splits</p>
              <p className="text-[10px] text-zinc-500 font-mono">Flutterwave splits &amp; payouts</p>
            </div>
          </Link>

          <Link
            to="/ucc/health"
            className="flex items-center space-x-3.5 p-4 bg-zinc-900/60 border border-zinc-800 hover:border-purple-500/50 rounded-2xl transition-all group"
          >
            <div className="w-9 h-9 rounded-xl grid place-items-center bg-zinc-900 border border-zinc-800 text-purple-400 group-hover:scale-105 transition-transform">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">System Status</p>
              <p className="text-[10px] text-zinc-500 font-mono">Server &amp; database</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;

