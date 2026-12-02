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
  Landmark,
  X,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';

export default function OrganizerLayout() {
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [showBankModal, setShowBankModal] = useState(false);
  const authUser = useAuthStore((state) => state.user);
  const setAuthUser = useAuthStore((state) => state.setUser);
  const [sessionUser, setSessionUser] = useState(authUser);
  const location = useLocation();
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  // Fetch user profile + check if payout bank account is configured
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
        }
      } catch (err) {
        try {
          const res = await api.get('/session');
          if (res.data?.authenticated && res.data?.user && isMounted) {
            setSessionUser(res.data.user);
            setAuthUser(res.data.user);
          }
        } catch (_) {}
      }
    };

    const checkBankSetup = async () => {
      try {
        if (sessionStorage.getItem('org_bank_prompt_dismissed') === '1') return;
        const walletRes = await api.get('/organizer/wallet');
        const pa = walletRes.data?.payout_account || {};
        const hasBank = Boolean(pa.account_number || pa.paystack_subaccount_code);
        if (!hasBank && isMounted && location.pathname !== '/organizer/wallet') {
          setShowBankModal(true);
        }
      } catch (_) {}
    };

    loadUserProfile();
    checkBankSetup();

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
    sessionStorage.removeItem('org_bank_prompt_dismissed');
    logout();
    navigate('/login');
  };

  const handleDismissBankModal = () => {
    sessionStorage.setItem('org_bank_prompt_dismissed', '1');
    setShowBankModal(false);
  };

  const handleGoToBankSetup = () => {
    sessionStorage.setItem('org_bank_prompt_dismissed', '1');
    setShowBankModal(false);
    navigate('/organizer/wallet');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#f8f9fc] relative">
      {/* Hero Animated Contour Lines behind everything */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <SteppedContourBackground />
        <div className="absolute inset-0 bg-gradient-to-b from-black/[0.02] via-black/[0.04] to-black/[0.08]" />
      </div>

      {/* Main Content Container (Clean top header only — logo on left, menu on right) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        {/* Top Header */}
        <header className="h-20 bg-black flex items-center justify-between px-4 lg:px-12 shrink-0">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center">
              <img src="/logo-white2.svg" alt="2DAWN" className="h-10 w-auto" />
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:gap-6">
            {/* User Profile Card with Dropdown Menu */}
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

      {/* Bank Account Setup Reminder Modal (on Sign Up / Sign In if bank not set up) */}
      {showBankModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-purple-200 p-6 sm:p-8 relative text-gray-900">
            <button
              type="button"
              onClick={handleDismissBankModal}
              className="absolute top-4 right-4 p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
              aria-label="Close bank setup popup"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-[#7c3aed] flex items-center justify-center mb-4">
              <Landmark className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">
              Set Up Your Payout Bank Account
            </h3>
            <p className="text-sm text-gray-600 mt-2 leading-relaxed">
              To receive ticket sales revenue directly to your Nigerian bank account via Flutterwave automatic split settlements, please link your bank details in your Wallet.
            </p>

            <div className="mt-4 p-3.5 rounded-2xl bg-purple-50 border border-purple-100 flex items-start gap-2.5 text-xs text-purple-900">
              <ShieldCheck className="w-4 h-4 text-[#7c3aed] shrink-0 mt-0.5" />
              <span>
                Your bank account is verified instantly with Flutterwave so every paid ticket settles straight to you without delays.
              </span>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleGoToBankSetup}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-sm transition shadow-lg shadow-purple-500/25"
              >
                <span>Set Up Bank Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleDismissBankModal}
                className="px-5 py-3.5 rounded-2xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-bold text-sm transition"
              >
                Later
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #CBD5E0; }
      `}</style>
    </div>
  );
}
