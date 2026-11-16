import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import SteppedContourBackground from '../SteppedContourBackground';
import { 
  LogOut, 
  Menu, 
  X, 
  Users, 
  DollarSign, 
  BarChart3, 
  Database, 
  Globe, 
  Landmark,
  ShieldCheck,
  Calendar,
  Activity,
  History,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';

const sidebarItems = [
  { name: 'Mission Control', shortName: 'Home', path: '/ucc/dashboard', icon: BarChart3 },
  { name: 'Events Catalog', shortName: 'Events', path: '/ucc/events', icon: Calendar },
  { name: 'Organizers', shortName: 'Promoters', path: '/ucc/organizers', icon: Users },
  { name: 'Transactions', shortName: 'Ledger', path: '/ucc/transactions', icon: DollarSign },
  { name: 'Withdrawals', shortName: 'Payouts', path: '/ucc/withdrawals', icon: Landmark },
  { name: 'Analytics', shortName: 'Analytics', path: '/ucc/analytics', icon: Activity },
  { name: 'Audit Log', shortName: 'Audit', path: '/ucc/activity', icon: History },
  { name: 'System Health', shortName: 'Health', path: '/ucc/health', icon: Database },
];

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 1024;
  });
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/ucc/login', { replace: true });
    }
  }, [navigate]);

  // Auto-close drawer on mobile when route changes
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/ucc/login');
  };

  const currentItem = sidebarItems.find(
    (item) => location.pathname === item.path || (item.path !== '/ucc' && location.pathname.startsWith(item.path + '/'))
  );

  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      {/* Dynamic 2DAWN Stepped Contour Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <SteppedContourBackground />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7c3aed]/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Mobile Backdrop Overlay (Tap outside to close sidebar) */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed left-0 top-0 h-full w-72 max-w-[85vw] bg-zinc-950/95 backdrop-blur-2xl border-r border-zinc-800/80 transition-transform duration-300 z-50 flex flex-col justify-between shadow-2xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo & Always-Visible Close Button inside Sidebar */}
          <div className="p-5 sm:p-6 border-b border-zinc-800/80">
            <div className="flex items-center justify-between gap-2">
              <Link to="/ucc/dashboard" className="flex items-center gap-3">
                <img src="/logo-white2.svg" alt="2DAWN" className="h-7 sm:h-8 w-auto" />
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700/80 transition-all active:scale-95"
                title="Close Sidebar"
                aria-label="Close Sidebar"
              >
                <X className="w-4 h-4" />
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider">Close</span>
              </button>
            </div>
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold tracking-widest uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>COMMAND CENTER // V2</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 p-3.5 sm:p-4 space-y-1 overflow-y-auto">
            <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold">
              // CORE OPERATIONS
            </div>
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || (item.path !== '/ucc' && location.pathname.startsWith(item.path + '/'));
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => {
                    if (window.innerWidth < 1024) setSidebarOpen(false);
                  }}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-2xl transition-all font-medium text-sm ${
                    isActive
                      ? 'bg-[#7c3aed] text-white font-bold shadow-lg shadow-purple-900/40'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
                  <span className="tracking-tight truncate">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Super Admin User Profile Section */}
          <div className="p-4 sm:p-5 border-t border-zinc-800/80 bg-zinc-900/30">
            <div className="flex items-center space-x-3 mb-3 p-2.5 rounded-2xl bg-zinc-900/60 border border-zinc-800">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-700 to-violet-500 flex items-center justify-center font-mono font-black text-white text-xs shadow-md shadow-purple-950/50 shrink-0">
                UCC
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate">Super Admin</p>
                <p className="text-[10px] font-mono text-purple-400 truncate">root@twodawn.co</p>
              </div>
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center justify-center space-x-2 w-full px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-500 border border-rose-500/20 hover:border-rose-500 rounded-xl transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Terminate Session</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`transition-all duration-300 relative z-10 pb-20 lg:pb-8 ${sidebarOpen ? 'lg:ml-72' : 'ml-0'}`}>
        {/* Sticky Top Navbar */}
        <header className="sticky top-0 z-30 bg-black/85 backdrop-blur-2xl border-b border-zinc-800/80">
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {/* Always-Visible Sidebar Toggle Button */}
              <button
                type="button"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="inline-flex items-center gap-2 px-3 py-2 text-zinc-200 hover:text-white bg-zinc-900/90 hover:bg-zinc-800 rounded-xl border border-zinc-700/80 transition-all active:scale-95 shrink-0 shadow-sm"
                title={sidebarOpen ? 'Hide Sidebar' : 'Open Sidebar'}
                aria-label="Toggle sidebar"
              >
                {sidebarOpen ? <PanelLeftClose className="w-4 h-4 text-purple-400" /> : <Menu className="w-4 h-4 text-purple-400" />}
                <span className="text-xs font-mono font-bold uppercase tracking-wider">
                  {sidebarOpen ? 'Hide Menu' : 'Menu'}
                </span>
              </button>

              <div className="hidden md:flex items-center gap-2 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="font-mono text-xs font-bold text-zinc-300 uppercase tracking-wider truncate">
                  {currentItem?.name || 'COMMAND CENTER'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <Link
                to="/"
                target="_blank"
                className="px-3 sm:px-4 py-2 text-xs font-bold font-mono uppercase tracking-wider text-zinc-300 hover:text-white bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700/80 hover:border-zinc-500 rounded-xl transition-all flex items-center gap-1.5 shadow-sm"
              >
                <Globe className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span className="hidden xs:inline">Live Site</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Dynamic Nested Page Content */}
        <main className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Quick-Navigation Bar (< lg) */}
      <nav className="fixed bottom-0 inset-x-0 z-30 h-16 bg-zinc-950/95 backdrop-blur-2xl border-t border-zinc-800/90 grid grid-cols-5 lg:hidden px-1">
        {sidebarItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-purple-400 font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-mono tracking-tight truncate max-w-[64px]">{item.shortName}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex flex-col items-center justify-center gap-1 text-zinc-300 hover:text-white"
        >
          <Menu className="w-4 h-4 text-purple-400" />
          <span className="text-[10px] font-mono font-bold">More</span>
        </button>
      </nav>
    </div>
  );
}

export default AdminLayout;
