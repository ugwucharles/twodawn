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
  ArrowUpRight,
  TrendingUp,
  Calendar,
  Layers,
  Activity
} from 'lucide-react';

function CustomAreaChart({ labels = [], data = [], color = 'purple', type = 'number' }) {
  if (!labels.length || !data.length) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-500 font-mono text-xs">
        // NO TELEMETRY DATA RECORDED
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
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">Connecting to Mission Control...</p>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return `₦${((amount || 0) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const statCards = [
    {
      title: 'Gross Ecosystem Volume',
      subtitle: 'Total volume processed',
      value: formatCurrency(stats?.stats?.revenue_total || 0),
      icon: DollarSign,
      glow: 'purple',
    },
    {
      title: '2DAWN Net Revenue',
      subtitle: 'Platform fee earnings',
      value: formatCurrency(stats?.stats?.twodawn_earnings_total || 0),
      icon: Landmark,
      glow: 'emerald',
    },
    {
      title: 'Volume Today',
      subtitle: '24h settlement total',
      value: formatCurrency(stats?.stats?.revenue_today || 0),
      icon: TrendingUp,
      glow: 'blue',
    },
    {
      title: 'Platform Cut Today',
      subtitle: '24h fee retained',
      value: formatCurrency(stats?.stats?.twodawn_earnings_today || 0),
      icon: Landmark,
      glow: 'cyan',
    },
    {
      title: 'All-Time Passes Sold',
      subtitle: 'Successful tickets issued',
      value: (stats?.stats?.tickets_total || 0).toLocaleString(),
      icon: Ticket,
      glow: 'orange',
    },
    {
      title: 'Passes Sold Today',
      subtitle: 'Orders in last 24h',
      value: (stats?.stats?.tickets_today || 0).toLocaleString(),
      icon: Ticket,
      glow: 'pink',
    },
    {
      title: 'Active Promoters',
      subtitle: 'Verified accounts',
      value: (stats?.stats?.organizers_total || 0).toLocaleString(),
      icon: Users,
      glow: 'violet',
    },
    {
      title: 'Failed Attempts',
      subtitle: 'Declined transactions',
      value: (stats?.stats?.payments_failed || 0).toLocaleString(),
      icon: AlertCircle,
      glow: 'rose',
    },
  ];

  const glowStyles = {
    purple: 'hover:border-purple-500/50 hover:shadow-purple-950/40 text-purple-400 bg-purple-500/10',
    emerald: 'hover:border-emerald-500/50 hover:shadow-emerald-950/40 text-emerald-400 bg-emerald-500/10',
    blue: 'hover:border-blue-500/50 hover:shadow-blue-950/40 text-blue-400 bg-blue-500/10',
    cyan: 'hover:border-cyan-500/50 hover:shadow-cyan-950/40 text-cyan-400 bg-cyan-500/10',
    orange: 'hover:border-orange-500/50 hover:shadow-orange-950/40 text-orange-400 bg-orange-500/10',
    pink: 'hover:border-pink-500/50 hover:shadow-pink-950/40 text-pink-400 bg-pink-500/10',
    violet: 'hover:border-violet-500/50 hover:shadow-violet-950/40 text-violet-400 bg-violet-500/10',
    rose: 'hover:border-rose-500/50 hover:shadow-rose-950/40 text-rose-400 bg-rose-500/10',
  };

  return (
    <div className="space-y-8">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold tracking-widest uppercase mb-2">
            <Activity className="w-3 h-3 text-emerald-400" />
            <span>// TELEMETRY ACTIVE</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Mission Control
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Real-time financial telemetry &amp; ecosystem operations for 2DAWN
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/ucc/transactions"
            className="px-4 py-2.5 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-900/40 flex items-center gap-1.5"
          >
            <span>Audit Ledger</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 8-Card KPI Matrix Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className={`bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-2xl sm:rounded-3xl p-4 sm:p-6 transition-all duration-300 shadow-xl relative overflow-hidden group ${glowStyles[stat.glow]}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-bold truncate">
                    {stat.title}
                  </p>
                  <p className="text-lg sm:text-2xl lg:text-3xl font-black text-white mt-1.5 sm:mt-2 tracking-tight truncate">
                    {stat.value}
                  </p>
                  <p className="text-[10px] text-zinc-500 mt-1 font-mono truncate">
                    {stat.subtitle}
                  </p>
                </div>
                <div className={`p-2 sm:p-3 rounded-xl sm:rounded-2xl border border-white/5 shrink-0 ${glowStyles[stat.glow]}`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>
            </div>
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
                Gross Revenue Trajectory
              </h2>
              <p className="text-xs text-zinc-400 font-mono mt-0.5">
                // 30-DAY SETTLED CASH FLOW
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
                Ticket Velocity
              </h2>
              <p className="text-xs text-zinc-400 font-mono mt-0.5">
                // UNITS ISSUED PER CYCLE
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
              Upcoming Event Pipeline
            </h2>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">
              // PRODUCTION STAGES &amp; DOORS
            </p>
          </div>
          <Link 
            to="/events" 
            target="_blank"
            className="text-xs font-mono font-bold text-purple-400 hover:text-purple-300 underline"
          >
            Browse Public Catalog →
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
              // NO IMMINENT STAGES SCHEDULED
            </div>
          )}
        </div>
      </div>

      {/* Operational Quick Launcher */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <h2 className="text-base sm:text-lg font-bold text-white mb-4 tracking-tight">
          Operational Direct Links
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/ucc/organizers"
            className="flex items-center space-x-3.5 p-4 bg-black/60 border border-zinc-800 hover:border-purple-500/40 rounded-2xl transition-all group"
          >
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">Promoter Registry</p>
              <p className="text-[10px] text-zinc-500 font-mono">Manage accounts</p>
            </div>
          </Link>

          <Link
            to="/ucc/transactions"
            className="flex items-center space-x-3.5 p-4 bg-black/60 border border-zinc-800 hover:border-purple-500/40 rounded-2xl transition-all group"
          >
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition-transform">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">Settlement Ledger</p>
              <p className="text-[10px] text-zinc-500 font-mono">Paystack records</p>
            </div>
          </Link>

          <Link
            to="/ucc/withdrawals"
            className="flex items-center space-x-3.5 p-4 bg-black/60 border border-zinc-800 hover:border-purple-500/40 rounded-2xl transition-all group"
          >
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors">Withdrawal Desk</p>
              <p className="text-[10px] text-zinc-500 font-mono">Payout approvals</p>
            </div>
          </Link>

          <Link
            to="/ucc/health"
            className="flex items-center space-x-3.5 p-4 bg-black/60 border border-zinc-800 hover:border-purple-500/40 rounded-2xl transition-all group"
          >
            <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-400 group-hover:scale-110 transition-transform">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-white group-hover:text-orange-300 transition-colors">Platform Diagnostics</p>
              <p className="text-[10px] text-zinc-500 font-mono">Heartbeat &amp; DB</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;

