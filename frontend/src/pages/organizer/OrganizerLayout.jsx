import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';
import SteppedContourBackground from '../../components/SteppedContourBackground';
import { 
  LayoutGrid, 
  Calendar, 
  ShoppingBag, 
  Scan, 
  Wallet, 
  Settings, 
  LogOut,
  ChevronDown,
  CheckCircle,
  Menu,
  X,
  PanelLeftClose
} from 'lucide-react';

export default function OrganizerLayout() {
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 1024;
  });
  const authUser = useAuthStore((state) => state.user);
  const setAuthUser = useAuthStore((state) => state.setUser);
  const [sessionUser, setSessionUser] = useState(authUser);
  const location = useLocation();
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  // Fetch real user profile and settings data on mount
  useEffect(() => {
    let isMounted = true;

    const loadUserProfile = async () => {
      try {
        const settingsRes = await api.get('/organizer/settings');
        if (settingsRes.data?.settings && isMounted) {
          const s = settingsRes.data.settings;
          const userObj = {
            username: s.username,
            name: s.name,
            email: s.email,
            profile_picture: s.profile_picture,
          };
          setSessionUser(userObj);
          setAuthUser(userObj);
          return;
        }
      } catch (err) {
        // Fallback to session endpoint
      }

      try {
        const res = await api.get('/session');
        if (res.data?.authenticated && res.data?.user && isMounted) {
          setSessionUser(res.data.user);
          setAuthUser(res.data.user);
        }
      } catch (err) {
        // Silently fail, user will see fallback
      }
    };

    loadUserProfile();

    return () => {
      isMounted = false;
    };
  }, [setAuthUser]);

  const resolveImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
      return url;
    }
    const baseUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || '';
    return `${baseUrl.replace(/\/$/, '')}/${url.replace(/^\//, '')}`;
  };

  const currentUser = sessionUser || authUser;
  const displayHandle = currentUser?.username ? `@${currentUser.username}` : '';
  const displayName = currentUser?.name || currentUser?.username || 'Organizer';
  const avatarName = encodeURIComponent(displayName);
  const fallbackAvatar = `https://ui-avatars.com/api/?name=${avatarName}&background=EDE9FE&color=7C3AED&bold=true`;
  const avatarSrc = resolveImageUrl(currentUser?.profile_picture) 
    || resolveImageUrl(currentUser?.avatar_url) 
    || fallbackAvatar;

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const navItems = [
    { path: '/organizer/dashboard', label: 'Dashboard', icon: LayoutGrid },
    { path: '/organizer/events', label: 'Events', icon: Calendar },
    { path: '/organizer/products', label: 'Products', icon: ShoppingBag },
    { path: '/organizer/orders', label: 'Orders', icon: ShoppingBag },
    { path: '/organizer/scanner', label: 'Scanner', icon: Scan },
    { path: '/organizer/scanned', label: 'Scanned', icon: CheckCircle },
  ];

  const otherItems = [
    { path: '/organizer/wallet', label: 'Wallet', icon: Wallet },
    { path: '/organizer/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#f8f9fc] relative">
      {/* Hero Animated Contour Lines behind everything */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <SteppedContourBackground />
        <div className="absolute inset-0 bg-gradient-to-b from-black/[0.02] via-black/[0.04] to-black/[0.08]" />
      </div>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Collapsible Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 bg-zinc-950 text-white flex flex-col border-r border-zinc-800 shrink-0 transition-all duration-300 ease-in-out shadow-2xl lg:shadow-none ${
          sidebarOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full lg:w-0 lg:overflow-hidden lg:border-r-0'
        }`}
      >
        <div className="h-20 px-5 flex items-center justify-between border-b border-zinc-800 shrink-0">
          <Link to="/" className="flex items-center">
            <img src="/logo-white2.svg" alt="2DAWN" className="h-8 w-auto" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700 text-xs font-bold transition"
            title="Close Sidebar"
          >
            <X className="w-4 h-4" />
            <span className="text-[10px] uppercase">Close</span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
          <div>
            <p className="px-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Main Menu</p>
            <ul className="space-y-1">
              {navItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                        active
                          ? 'bg-[#7c3aed] text-white shadow-md shadow-purple-950/50'
                          : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="px-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Account</p>
            <ul className="space-y-1">
              {otherItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                        active
                          ? 'bg-[#7c3aed] text-white shadow-md shadow-purple-950/50'
                          : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <div className="p-4 border-t border-zinc-800 shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 text-xs font-bold uppercase tracking-wider transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        {/* Top Header */}
        <header className="h-20 bg-black flex items-center justify-between px-4 lg:px-10 shrink-0 gap-3">
          <div className="flex items-center gap-3">
            {/* Always-Visible Sidebar Open/Close Button */}
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 transition active:scale-95"
              title="Toggle Sidebar Menu"
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4 text-purple-400" /> : <Menu className="w-4 h-4 text-purple-400" />}
              <span className="text-xs font-bold uppercase tracking-wider">Menu</span>
            </button>

            <Link to="/" className="flex items-center">
              <img src="/logo-white2.svg" alt="2DAWN" className="h-8 sm:h-9 w-auto" />
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:gap-6">
            {/* User Profile Card with Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-3 bg-white pl-1 pr-4 py-1 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all"
              >
                <img
                  key={avatarSrc}
                  src={avatarSrc}
                  alt={displayName}
                  className="w-8 h-8 rounded-xl object-cover bg-purple-50"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = fallbackAvatar;
                  }}
                />
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-black text-gray-900 leading-tight">{displayName}</p>
                  {displayHandle && (
                    <p className="text-[9px] font-bold text-purple-500 uppercase tracking-tighter">{displayHandle}</p>
                  )}
                </div>
                <ChevronDown className="w-4 h-4 text-black ml-1 transition-transform" />
              </button>

              {/* Dropdown Menu */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50">
                  {navItems.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="block px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                      onClick={() => setProfileDropdownOpen(false)}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className="w-4 h-4 text-gray-400" />
                        {item.label}
                      </div>
                    </Link>
                  ))}
                  <div className="border-t border-gray-100 my-2"></div>
                  {otherItems.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="block px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                      onClick={() => setProfileDropdownOpen(false)}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className="w-4 h-4 text-gray-400" />
                        {item.label}
                      </div>
                    </Link>
                  ))}
                  <div className="border-t border-gray-100 my-2"></div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <LogOut className="w-4 h-4 text-red-400" />
                      Logout
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Body */}
        <main className="flex-1 overflow-y-auto w-full px-4 lg:px-12 pb-12 custom-scrollbar">
          <Outlet />
        </main>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #CBD5E0; }
      `}</style>
    </div>
  );
}
