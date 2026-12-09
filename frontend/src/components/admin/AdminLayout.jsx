import { useEffect, useState, useMemo, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import SteppedContourBackground from '../SteppedContourBackground';
import { 
  BarChart3, 
  Calendar, 
  DollarSign, 
  Users, 
  TrendingUp, 
  QrCode, 
  Database,
  Search,
  ChevronDown,
  Plus,
  Mail,
  Tag
} from 'lucide-react';

const ADMIN_NAV_TREE = [
  {
    type: 'link',
    id: 'dashboard',
    name: 'Dashboard',
    path: '/ucc/dashboard',
    icon: BarChart3,
  },
  {
    type: 'group',
    id: 'events-group',
    name: 'Events',
    icon: Calendar,
    children: [
      { name: 'All Events', path: '/ucc/events' },
      { name: 'Categories & Tags', path: '/ucc/categories' },
      { name: 'Add Event', path: '/organizer/events/create' },
    ],
  },
  {
    type: 'group',
    id: 'bookings-group',
    name: 'Orders & Payments',
    icon: DollarSign,
    children: [
      { name: 'Customers & Attendees', path: '/ucc/customers' },
      { name: 'Transactions', path: '/ucc/transactions' },
      { name: 'Payouts & Splits', path: '/ucc/withdrawals' },
    ],
  },
  {
    type: 'group',
    id: 'organizers-group',
    name: 'Organizers',
    icon: Users,
    children: [
      { name: 'All Organizers', path: '/ucc/organizers' },
      { name: 'Add Organizer', path: '/organizer/register' },
    ],
  },
  {
    type: 'link',
    id: 'mail',
    name: 'Mail Broadcast',
    path: '/ucc/mail',
    icon: Mail,
  },
  {
    type: 'link',
    id: 'analytics',
    name: 'Analytics',
    path: '/ucc/analytics',
    icon: TrendingUp,
  },
  {
    type: 'link',
    id: 'scanners',
    name: 'Ticket Scanner',
    path: '/organizer/scanner',
    icon: QrCode,
  },
  {
    type: 'group',
    id: 'system-governance',
    name: 'Settings & System',
    icon: Database,
    children: [
      { name: 'Activity Log', path: '/ucc/activity' },
      { name: 'System Status', path: '/ucc/health' },
    ],
  },
];

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileExpanded, setProfileExpanded] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [menuSearchQuery, setMenuSearchQuery] = useState('');
  const [openGroups, setOpenGroups] = useState({});

  const dropdownRef = useRef(null);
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

    // Close mobile drawer on route change
    setSidebarOpen(false);
  }, [location.pathname]);

  // Close account dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setAccountDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
      if (item.type === 'link' && (location.pathname === item.path || (item.path !== '/ucc' && location.pathname.startsWith(item.path + '/')))) {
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
    return 'Admin';
  }, [location.pathname]);

  // Filtered menu items based on live search (JMB style)
  const filteredNavTree = useMemo(() => {
    const q = menuSearchQuery.trim().toLowerCase();
    if (!q) return ADMIN_NAV_TREE;

    return ADMIN_NAV_TREE.map((item) => {
      if (item.type === 'link') {
        const match = item.name.toLowerCase().includes(q);
        return match ? item : null;
      }
      if (item.type === 'group') {
        const parentMatch = item.name.toLowerCase().includes(q);
        const matchingChildren = item.children.filter((c) => c.name.toLowerCase().includes(q));
        if (parentMatch) return item;
        if (matchingChildren.length > 0) {
          return { ...item, children: matchingChildren };
        }
        return null;
      }
      return null;
    }).filter(Boolean);
  }, [menuSearchQuery]);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-zinc-950/95 backdrop-blur-2xl border-r border-zinc-800 text-zinc-300">
      {/* 1. Brand Header (64px / h-16, matches JMB layout) */}
      <div className="h-16 px-5 border-b border-zinc-800 flex items-center justify-between shrink-0">
        <Link to="/ucc/dashboard" className="flex items-center gap-2.5">
          <img src="/logo-white2.svg" alt="2DAWN" className="h-7 w-auto" />
          <span className="text-[10px] font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded-full bg-purple-950/60 border border-purple-500/30 text-purple-300">
            ADMIN
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden w-10 h-10 -mr-1.5 flex items-center justify-center focus:outline-none active:scale-95 transition-transform"
          aria-label="Close navigation menu"
        >
          <span className="relative block w-5 h-3.5">
            <span className="absolute right-0 h-[2px] rounded-full bg-white top-1/2 -translate-y-1/2 w-5 rotate-45 transition-all" />
            <span className="absolute right-0 h-[2px] rounded-full bg-purple-400 top-1/2 -translate-y-1/2 w-5 -rotate-45 transition-all" />
          </span>
        </button>
      </div>

      {/* 2. JMB-Style Collapsible Identity Card */}
      <div className="p-3.5 border-b border-zinc-800 shrink-0">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
          <button
            type="button"
            onClick={() => setProfileExpanded(!profileExpanded)}
            className="w-full flex items-center gap-3 text-left group transition-all"
            aria-expanded={profileExpanded}
          >
            <div className="w-9 h-9 rounded-full bg-[#7c3aed] flex items-center justify-center font-mono font-bold text-white text-xs shadow-md shadow-purple-950/50 shrink-0">
              AD
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-white truncate leading-tight group-hover:text-purple-300 transition-colors">
                2DAWN Super Admin
              </div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 mt-0.5">
                Super Admin
              </div>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 group-hover:text-white transition-transform duration-200 shrink-0 ${profileExpanded ? 'rotate-180' : ''}`} />
          </button>

          {/* Sub-Actions Inside Identity Card */}
          {profileExpanded && (
            <div className="mt-2.5 pt-2.5 border-t border-zinc-800 space-y-1">
              <Link
                to="/"
                target="_blank"
                className="block px-2.5 py-1.5 rounded-lg text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors font-medium"
              >
                View Website
              </Link>
              <Link
                to="/organizer/dashboard"
                className="block px-2.5 py-1.5 rounded-lg text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors font-medium"
              >
                Organizer Portal
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left block px-2.5 py-1.5 rounded-lg text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors font-medium"
              >
                Log Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. JMB-Style Live Menu Search Bar */}
      <div className="px-3.5 pt-3 pb-2 shrink-0">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
          <input
            type="search"
            value={menuSearchQuery}
            onChange={(e) => setMenuSearchQuery(e.target.value)}
            placeholder="Search Menu Here..."
            className="w-full h-10 pl-9 pr-3 text-xs rounded-xl bg-zinc-900/60 border border-zinc-800 text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500 transition-colors font-mono"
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
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#7c3aed] text-white font-bold shadow-lg shadow-purple-900/40'
                      : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                  }`}
                >
                  <span className="w-5 inline-flex justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            }

            // Collapsible Group
            if (item.type === 'group') {
              const isGroupActive = item.children.some(
                (c) => location.pathname === c.path || (c.path !== '/ucc' && location.pathname.startsWith(c.path + '/'))
              );
              const isOpen = Boolean(openGroups[item.id]) || Boolean(menuSearchQuery.trim());

              return (
                <div key={item.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.id)}
                    className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-medium transition-colors text-left ${
                      isGroupActive
                        ? 'bg-zinc-900 text-white font-bold'
                        : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <span className="w-5 inline-flex justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="truncate">{item.name}</span>
                    </div>
                    <ChevronDown className={`w-3.5 h-3.5 text-zinc-500 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-white' : ''}`} />
                  </button>

                  {isOpen && (
                    <div className="py-1 space-y-0.5 animate-fadeIn">
                      {item.children.map((sub) => {
                        const isSubActive = location.pathname === sub.path || (sub.path !== '/ucc' && location.pathname.startsWith(sub.path + '/'));
                        return (
                          <Link
                            key={sub.path}
                            to={sub.path}
                            onClick={() => setSidebarOpen(false)}
                            className={`relative flex items-center pl-10 pr-3 py-2 rounded-xl text-xs transition-colors ${
                              isSubActive
                                ? 'text-white font-bold bg-zinc-900/70'
                                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`absolute left-5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full transition-colors ${
                                isSubActive ? 'bg-[#7c3aed]' : 'bg-zinc-600'
                              }`}
                            />
                            <span className="truncate">{sub.name}</span>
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
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <SteppedContourBackground />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7c3aed]/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Desktop Fixed Left Sidebar (264px = matching JMB) */}
      <aside className="hidden lg:block w-[264px] shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop & Drawer */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}
      <div
        className={`fixed inset-y-0 left-0 w-[264px] max-w-[85vw] z-50 shadow-2xl transition-transform duration-300 ease-out lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </div>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 lg:pl-[264px] flex flex-col min-h-screen relative z-10">
        {/* Sticky Top Header (64px / h-16, exact JMB layout) */}
        <header className="sticky top-0 z-20 h-16 bg-black/85 backdrop-blur-2xl border-b border-zinc-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Mobile 2-Dash Menu Toggle & Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden w-10 h-10 flex items-center justify-center focus:outline-none active:scale-95 transition-transform shrink-0"
              aria-label="Toggle menu"
            >
              <span className="relative block w-5 h-3.5">
                <span className={`absolute right-0 h-[2px] rounded-full bg-white transition-all duration-300 ${sidebarOpen ? 'top-1/2 -translate-y-1/2 w-5 rotate-45' : 'top-0 w-5'}`} />
                <span className={`absolute right-0 h-[2px] rounded-full bg-purple-400 transition-all duration-300 ${sidebarOpen ? 'top-1/2 -translate-y-1/2 w-5 -rotate-45' : 'top-2.5 w-3'}`} />
              </span>
            </button>
            <div className="font-mono text-xs font-bold text-zinc-300 uppercase tracking-wider truncate">
              {currentTitle}
            </div>
          </div>

          {/* Right: JMB Topbar Actions & Account Dropdown */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <Link
              to="/organizer/events/create"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#7c3aed] hover:bg-[#6d28d9] rounded-xl border border-purple-500/40 shadow-sm shadow-purple-900/40 transition-all active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Event</span>
            </Link>

            <Link
              to="/"
              target="_blank"
              className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-bold font-mono text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl transition-all shadow-sm"
            >
              View Website
            </Link>

            {/* JMB-Style Topbar Account Dropdown */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
                className="inline-flex items-center gap-2 p-1 pr-2 rounded-xl border border-transparent hover:border-zinc-800 hover:bg-zinc-900 transition-colors"
                aria-label="Account menu"
                aria-expanded={accountDropdownOpen}
              >
                <span className="w-8 h-8 rounded-full bg-[#7c3aed] text-white font-bold text-xs uppercase grid place-items-center shrink-0 shadow-sm">
                  AD
                </span>
                <span className="hidden sm:inline text-xs font-bold text-white max-w-[120px] truncate">
                  Admin
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${accountDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {accountDropdownOpen && (
                <div className="absolute right-0 top-[calc(100%+0.5rem)] min-w-[200px] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-1.5 z-40 animate-fadeIn">
                  <div className="px-3 py-2 border-b border-zinc-800/80 mb-1">
                    <p className="text-xs font-bold text-white">2DAWN Super Admin</p>
                    <p className="text-[10px] font-mono text-zinc-500">Platform Admin</p>
                  </div>
                  <Link
                    to="/"
                    target="_blank"
                    onClick={() => setAccountDropdownOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
                  >
                    View Website
                  </Link>
                  <Link
                    to="/organizer/dashboard"
                    onClick={() => setAccountDropdownOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
                  >
                    Organizer Portal
                  </Link>
                  <div className="h-px bg-zinc-800 my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setAccountDropdownOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-left block px-3 py-2 rounded-xl text-xs text-rose-400 hover:bg-rose-500/10 transition-colors font-medium"
                  >
                    Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Nested Page Content (NO bottom navigation, clean pb-10) */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full pb-12">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
