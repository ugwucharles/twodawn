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
  Activity
} from 'lucide-react';

const sidebarItems = [
  { name: 'Mission Control', path: '/ucc/dashboard', icon: BarChart3 },
  { name: 'Events Catalog', path: '/ucc/events', icon: Calendar },
  { name: 'Organizers', path: '/ucc/organizers', icon: Users },
  { name: 'Transactions', path: '/ucc/transactions', icon: DollarSign },
  { name: 'Withdrawals', path: '/ucc/withdrawals', icon: Landmark },
  { name: 'Analytics', path: '/ucc/analytics', icon: Activity },
  { name: 'System Health', path: '/ucc/health', icon: Database },
];

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/ucc/login', { replace: true });
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/ucc/login');
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      {/* Dynamic 2DAWN Stepped Contour Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <SteppedContourBackground />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7c3aed]/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Sidebar */}
      <aside 
        className={`fixed left-0 top-0 h-full w-72 bg-zinc-950/90 backdrop-blur-2xl border-r border-zinc-800/80 transition-transform duration-300 z-50 flex flex-col justify-between shadow-2xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo & Header */}
          <div className="p-6 border-b border-zinc-800/80">
            <Link to="/ucc/dashboard" className="flex items-center gap-3">
              <img src="/logo-white2.svg" alt="2DAWN" className="h-8 w-auto" />
            </Link>
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold tracking-widest uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>COMMAND CENTER // V2</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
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
                  className={`flex items-center space-x-3 px-4 py-3 rounded-2xl transition-all font-medium text-sm ${
                    isActive
                      ? 'bg-[#7c3aed] text-white font-bold shadow-lg shadow-purple-900/40'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
                  <span className="tracking-tight">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Super Admin User Profile Section */}
          <div className="p-5 border-t border-zinc-800/80 bg-zinc-900/30">
            <div className="flex items-center space-x-3 mb-4 p-2 rounded-2xl bg-zinc-900/60 border border-zinc-800">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-700 to-violet-500 flex items-center justify-center font-mono font-black text-white text-xs shadow-md shadow-purple-950/50">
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
      <div className={`transition-all duration-300 relative z-10 ${sidebarOpen ? 'lg:ml-72' : 'ml-0'}`}>
        {/* Top Navbar */}
        <header className="sticky top-0 z-40 bg-black/80 backdrop-blur-2xl border-b border-zinc-800/80">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl border border-zinc-800 transition-colors"
                title="Toggle sidebar"
              >
                {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <div className="hidden sm:flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono text-xs font-bold text-zinc-300 uppercase tracking-wider">
                  NODE 01 // PRODUCTION SYSTEM READY
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <Link
                to="/"
                target="_blank"
                className="px-4 py-2 text-xs font-bold font-mono uppercase tracking-wider text-zinc-300 hover:text-white bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700/80 hover:border-zinc-500 rounded-xl transition-all flex items-center space-x-2 shadow-sm"
              >
                <Globe className="w-3.5 h-3.5 text-purple-400" />
                <span>Live Site →</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Dynamic Nested Page Content */}
        <main className="p-6 sm:p-8 lg:p-10 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;

