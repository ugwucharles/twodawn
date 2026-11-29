import { useEffect, useState, useMemo } from 'react';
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
  ChevronDown,
  Search,
  Ticket,
  PlusCircle,
  TrendingUp,
  QrCode,
  Sliders,
  ExternalLink
} from 'lucide-react';

const ADMIN_NAV_TREE = [
  {
    type: 'link',
    id: 'dashboard',
    name: 'Dashboard',
    shortName: 'Home',
    path: '/ucc/dashboard',
    icon: BarChart3,
  },
  {
    type: 'group',
    id: 'events-group',
    name: 'Event Management',
    shortName: 'Events',
    icon: Calendar,
    children: [
      { name: 'Add Event', path: '/organizer/events/create', shortName: 'Add' },
      { name: 'All Events', path: '/ucc/events', shortName: 'Events' },
    ],
  },
  {
    type: 'group',
    id: 'bookings-group',
    name: 'Bookings & Ledger',
    shortName: 'Ledger',
    icon: DollarSign,
    children: [
      { name: 'All Transactions', path: '/ucc/transactions', shortName: 'Transactions' },
      { name: 'Withdrawals & Payouts', path: '/ucc/withdrawals', shortName: 'Withdrawals' },
    ],
  },
  {
    type: 'group',
    id: 'organizers-group',
    name: 'Organizers Management',
    shortName: 'Promoters',
    icon: Users,
    children: [
      { name: 'Registered Organizers', path: '/ucc/organizers', shortName: 'Organizers' },
      { name: 'Onboard Organizer', path: '/organizer/register', shortName: 'New Org' },
    ],
  },
  {
    type: 'link',
    id: 'analytics',
    name: 'Telemetry & Analytics',
    shortName: 'Analytics',
    path: '/ucc/analytics',
    icon: TrendingUp,
  },
  {
    type: 'link',
    id: 'scanners',
    name: 'Staff & Scanners',
    shortName: 'Scanner',
    path: '/organizer/scanner',
    icon: QrCode,
  },
  {
    type: 'group',
    id: 'system-governance',
    name: 'System Governance',
    shortName: 'System',
    icon: Database,
    children: [
      { name: 'Audit Log', path: '/ucc/activity', shortName: 'Audit' },
      { name: 'System Health', path: '/ucc/health', shortName: 'Health' },
    ],
  },
];

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 1024;
  });
  const [profileExpanded, setProfileExpanded] = useState(false);
  const [menuSearchQuery, setMenuSearchQuery] = useState('');
  const [openGroups, setOpenGroups] = useState({});

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/ucc/login', { replace: true });
    }
  }, [navigate]);

  // Auto-expand group that contains active link on route change
  useEffect(() => {
    ADMIN_NAV_TREE.forEach((item) => {
      if (item.type === 'group' && item.children) {
        const hasActiveChild = item.children.some(
          (c) => location.pathname === c.path || (c.path !== '/ucc' && location.pathname.startsWith(c.path + '/'))
        );
        if (hasActiveChild) {
          setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
        }
      }
    });

    // Auto-close on mobile
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  const toggleGroup = (groupId) => {
    setOpenGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/ucc/login');
  };

  // Find active navigation item title for header breadcrumbs
  const currentTitle = useMemo(() => {
    for (const item of ADMIN_NAV_TREE) {
      if (item.type === 'link' && (location.pathname === item.path || location.pathname.startsWith(item.path + '/'))) {
        return item.name;
      }
      if (item.type === 'group' && item.children) {
        for (const child of item.children) {
          if (location.pathname === child.path || (child.path !== '/ucc' && location.pathname.startsWith(child.path + '/'))) {
            return `${item.name} / ${child.name}`;
          }
        }
      }
    }
    return 'COMMAND CENTER';
  }, [location.pathname]);

  // Filtered menu items based on live search
  const filteredNavTree = useMemo(() => {
    const q = menuSearchQuery.trim().toLowerCase();
    if (!q) return ADMIN_NAV_TREE;

    return ADMIN_NAV_TREE.map((item) => {
      if (item.type === 'link') {
        const match = item.name.toLowerCase().includes(q) || item.shortName.toLowerCase().includes(q);
        return match ? item : null;
      }
      if (item.type === 'group') {
        const parentMatch = item.name.toLowerCase().includes(q);
        const matchingChildren = item.children.filter(
          (c) => c.name.toLowerCase().includes(q) || c.shortName.toLowerCase().includes(q)
        );
        if (parentMatch || matchingChildren.length > 0) {
          return {
            ...item,
            children: parentMatch ? item.children : matchingChildren,
            forceOpen: true,
          };
        }
        return null;
      }
      return null;
    }).filter(Boolean);
  }, [menuSearchQuery]);

  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      {/* Dynamic 2DAWN Stepped Contour Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <SteppedContourBackground />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7c3aed]/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* JMB-Structured Sidebar in 2DAWN Colors */}
      <aside 
        className={`fixed left-0 top-0 h-full w-72 max-w-[85vw] bg-zinc-950/95 backdrop-blur-2xl border-r border-zinc-800/80 transition-transform duration-300 z-50 flex flex-col justify-between shadow-2xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* 1. Logo Header */}
          <div className="p-4 sm:p-5 border-b border-zinc-800/80 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <Link to="/ucc/dashboard" className="flex items-center gap-2.5">
                <img src="/logo-white2.svg" alt="2DAWN" className="h-7 w-auto" />
                <span className="text-[10px] font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded-full bg-purple-950/60 border border-purple-500/30 text-purple-300">
                  ADMIN
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden inline-flex items-center p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition-all"
                title="Close Sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 2. JMB-Style Collapsible Identity Card */}
          <div className="p-3.5 border-b border-zinc-800/80 shrink-0">
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-3">
              <button
                type="button"
                onClick={() => setProfileExpanded(!profileExpanded)}
                className="w-full flex items-center gap-3 text-left group transition-all"
                aria-expanded={profileExpanded}
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-700 to-violet-500 flex items-center justify-center font-mono font-black text-white text-xs shadow-md shadow-purple-950/50 shrink-0">
                  UCC
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate leading-tight group-hover:text-purple-300 transition-colors">
                    2DAWN Super Admin
                  </div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-400 mt-0.5">
                    ROOT // MISSION CONTROL
                  </div>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 group-hover:text-white transition-transform duration-200 shrink-0 ${profileExpanded ? 'rotate-180' : ''}`} />
              </button>

              {/* Sub-Actions Inside Identity Card */}
              {profileExpanded && (
                <div className="mt-2.5 pt-2.5 border-t border-zinc-800/80 space-y-1 animate-fadeIn">
                  <Link
                    to="/"
                    target="_blank"
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-zinc-300 hover:text-white hover:bg-zinc-800/70 transition-colors font-medium"
                  >
                    <span>Live Storefront</span>
                    <ExternalLink className="w-3 h-3 text-purple-400" />
                  </Link>
                  <Link
                    to="/organizer/dashboard"
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-zinc-300 hover:text-white hover:bg-zinc-800/70 transition-colors font-medium"
                  >
                    <span>Organizer Portal</span>
                    <Sliders className="w-3 h-3 text-purple-400" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors font-medium text-left"
                  >
                    <span>Terminate Session</span>
                    <LogOut className="w-3 h-3 text-rose-400" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 3. JMB-Style Live Menu Search Bar */}
          <div className="px-3.5 pt-3 pb-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
              <input
                type="search"
                value={menuSearchQuery}
                onChange={(e) => setMenuSearchQuery(e.target.value)}
                placeholder="Search Menu Here..."
                className="w-full h-9 pl-9 pr-3 text-xs rounded-xl bg-zinc-900/60 border border-zinc-800/90 text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500/70 transition-colors font-mono"
              />
            </div>
          </div>

          {/* 4. JMB-Style Collapsible Navigation Tree */}
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto overscroll-contain">
            {filteredNavTree.length === 0 ? (
              <p className="text-xs text-zinc-500 font-mono text-center py-6">
                No menu items match &ldquo;{menuSearchQuery}&rdquo;
              </p>
            ) : (
              filteredNavTree.map((item) => {
                const Icon = item.icon;

                // Single Top-Level Link
                if (item.type === 'link') {
                  const isActive = location.pathname === item.path || (item.path !== '/ucc' && location.pathname.startsWith(item.path + '/'));
                  return (
                    <Link
                      key={item.id}
                      to={item.path}
                      onClick={() => {
                        if (window.innerWidth < 1024) setSidebarOpen(false);
                      }}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
                        isActive
                          ? 'bg-[#7c3aed] text-white font-bold shadow-lg shadow-purple-900/40'
                          : 'text-zinc-300 hover:bg-zinc-900/70 hover:text-white'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                }

                // Collapsible Group
                if (item.type === 'group') {
                  const isOpen = item.forceOpen || openGroups[item.id];
                  const hasActiveChild = item.children?.some(
                    (c) => location.pathname === c.path || (c.path !== '/ucc' && location.pathname.startsWith(c.path + '/'))
                  );

                  return (
                    <div key={item.id} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => toggleGroup(item.id)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                          hasActiveChild ? 'text-purple-300 font-bold bg-purple-950/20' : 'text-zinc-300 hover:bg-zinc-900/60 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 truncate">
                          <Icon className={`w-4 h-4 shrink-0 ${hasActiveChild ? 'text-purple-400' : 'text-zinc-400'}`} />
                          <span className="truncate">{item.name}</span>
                        </div>
                        <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
                      </button>

                      {/* Sub-Links */}
                      {isOpen && item.children && (
                        <div className="pl-9 pr-1 py-1 space-y-1">
                          {item.children.map((sub) => {
                            const isSubActive = location.pathname === sub.path || (sub.path !== '/ucc' && location.pathname.startsWith(sub.path + '/'));
                            return (
                              <Link
                                key={sub.path}
                                to={sub.path}
                                onClick={() => {
                                  if (window.innerWidth < 1024) setSidebarOpen(false);
                                }}
                                className={`block px-3 py-1.5 rounded-lg text-xs transition-colors font-medium ${
                                  isSubActive
                                    ? 'bg-[#7c3aed] text-white font-bold shadow-sm shadow-purple-900/30'
                                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
                                }`}
                              >
                                {sub.name}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return null;
              })
            )}
          </nav>

          {/* 5. Sidebar Footer Session Status */}
          <div className="p-3.5 border-t border-zinc-800/80 bg-zinc-950/80 shrink-0">
            <div className="flex items-center justify-between px-2 py-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
                  EDGE STATUS // ONLINE
                </span>
              </div>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`transition-all duration-300 relative z-10 pb-20 lg:pb-8 ${sidebarOpen ? 'lg:ml-72' : 'ml-0'}`}>
        {/* JMB-Positioned Sticky Header */}
        <header className="sticky top-0 z-30 bg-black/85 backdrop-blur-2xl border-b border-zinc-800/80">
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 gap-3">
            {/* Left: Sidebar Toggle + Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="inline-flex items-center gap-2 px-3 py-2 text-zinc-200 hover:text-white bg-zinc-900/90 hover:bg-zinc-800 rounded-xl border border-zinc-700/80 transition-all active:scale-95 shrink-0 shadow-sm"
                title={sidebarOpen ? 'Hide Sidebar' : 'Open Sidebar'}
                aria-label="Toggle sidebar"
              >
                {sidebarOpen ? <PanelLeftClose className="w-4 h-4 text-purple-400" /> : <Menu className="w-4 h-4 text-purple-400" />}
                <span className="text-xs font-mono font-bold uppercase tracking-wider hidden sm:inline">
                  {sidebarOpen ? 'Hide' : 'Menu'}
                </span>
              </button>

              <div className="flex items-center gap-2 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="font-mono text-xs font-bold text-zinc-300 uppercase tracking-wider truncate">
                  {currentTitle}
                </span>
              </div>
            </div>

            {/* Right: Quick Action Buttons (JMB Style) */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <Link
                to="/organizer/events/create"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white bg-[#7c3aed] hover:bg-[#6d28d9] rounded-xl border border-purple-500/40 shadow-sm shadow-purple-900/40 transition-all active:scale-95"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>New Event</span>
              </Link>

              <Link
                to="/"
                target="_blank"
                className="px-3 py-1.5 text-xs font-bold font-mono uppercase tracking-wider text-zinc-300 hover:text-white bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700/80 hover:border-zinc-500 rounded-xl transition-all flex items-center gap-1.5 shadow-sm"
              >
                <Globe className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span className="hidden xs:inline">Storefront</span>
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
        {ADMIN_NAV_TREE.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const targetPath = item.type === 'group' ? item.children[0].path : item.path;
          const isActive = location.pathname === targetPath || (targetPath !== '/ucc' && location.pathname.startsWith(targetPath + '/'));
          return (
            <Link
              key={item.id}
              to={targetPath}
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
