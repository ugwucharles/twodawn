import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useAuthStore from '../store/authStore'
import { 
  LayoutGrid, 
  Calendar, 
  ShoppingBag, 
  Scan, 
  Wallet, 
  Settings, 
  LogOut,
  ChevronDown,
  X,
  Menu
} from 'lucide-react'

function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const logout = useAuthStore((state) => state.logout)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    setProfileDropdownOpen(false)
    setIsOpen(false)
    navigate('/')
  }

  const handlePricingClick = (e) => {
    e.preventDefault()
    setIsOpen(false)
    if (window.location.pathname === '/') {
      const el = document.getElementById('pricing')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    } else {
      navigate('/')
      setTimeout(() => {
        const el = document.getElementById('pricing')
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 150)
    }
  }

  const navItems = [
    { path: '/organizer/dashboard', label: 'Dashboard', icon: LayoutGrid },
    { path: '/organizer/events', label: 'Events', icon: Calendar },
    { path: '/organizer/orders', label: 'Orders', icon: ShoppingBag },
    { path: '/organizer/scanner', label: 'Scanner', icon: Scan },
  ]

  const otherItems = [
    { path: '/organizer/wallet', label: 'Wallet', icon: Wallet },
    { path: '/organizer/settings', label: 'Settings', icon: Settings },
  ]

  return (
    <>
      {/* Overlay for mobile menu */}
      {(isOpen || profileDropdownOpen) && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
          onClick={() => { setIsOpen(false); setProfileDropdownOpen(false) }}
        />
      )}

      {/* ===================== DESKTOP HEADER ===================== */}
      <header className="fixed top-4 left-0 right-0 z-[100] hidden lg:flex items-center justify-center px-6">
        <div className="flex items-stretch h-[52px] gap-1.5 w-full max-w-4xl">

          {/* Logo pill — rounded left */}
          <Link
            to="/"
            className="px-5 flex items-center bg-[#1a1a1a] border border-[#2d2d2d] rounded-l-full rounded-r-xl hover:bg-[#222] transition-colors shrink-0"
          >
            <img src="/logo-white2.svg" alt="2DAWN" className="h-7 w-auto" />
          </Link>

          {/* Nav links — dark pill center with 2 on left, 2 on right */}
          <nav className="flex items-stretch justify-center bg-[#1a1a1a] border border-[#2d2d2d] rounded-xl text-white text-sm font-light flex-1 px-2">
            <div className="flex items-stretch justify-center flex-1">
              <Link to="/events" className="px-4 flex items-center text-white hover:text-white/80 transition-colors whitespace-nowrap">
                Discover events
              </Link>
              <Link to="/find-tickets" className="px-4 flex items-center text-white hover:text-white/80 transition-colors whitespace-nowrap">
                Find my tickets
              </Link>
            </div>
            <div className="w-px bg-[#2d2d2d] my-2.5 self-stretch" />
            <div className="flex items-stretch justify-center flex-1">
              <a
                href="#pricing"
                onClick={handlePricingClick}
                className="px-4 flex items-center text-white hover:text-white/80 transition-colors whitespace-nowrap cursor-pointer"
              >
                Pricing
              </a>
              <Link to="/organizer/login" className="px-4 flex items-center text-white hover:text-white/80 transition-colors whitespace-nowrap">
                Create event
              </Link>
            </div>
          </nav>

          {/* Right action — rounded right */}
          <div className="flex items-stretch gap-1.5 shrink-0">
            {!isAuthenticated && (
              <Link
                to="/organizer/login"
                className="px-6 flex items-center bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-semibold text-sm rounded-xl rounded-r-full transition-colors whitespace-nowrap"
              >
                Sign in
              </Link>
            )}

            {isAuthenticated && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="h-full px-5 flex items-center gap-2 bg-white hover:bg-gray-100 text-[#1a1a1a] font-semibold text-sm rounded-xl rounded-r-full border border-[#e4e4e4] transition-colors"
                >
                  <span>Account</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${profileDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {profileDropdownOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] w-52 bg-[#1a1b1c] border border-[#2a2a2a] rounded-2xl p-1 z-50 shadow-2xl">
                    {navItems.map((item) => (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#b0b0b0] hover:text-white hover:bg-white/5 transition-colors"
                      >
                        <item.icon className="w-4 h-4 shrink-0" />
                        {item.label}
                      </Link>
                    ))}
                    <div className="border-t border-[#2a2a2a] my-1" />
                    {otherItems.map((item) => (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#b0b0b0] hover:text-white hover:bg-white/5 transition-colors"
                      >
                        <item.icon className="w-4 h-4 shrink-0" />
                        {item.label}
                      </Link>
                    ))}
                    <div className="border-t border-[#2a2a2a] my-1" />
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </header>

      {/* ===================== MOBILE HEADER (Same 3-Segment Style as Desktop) ===================== */}
      <header className="fixed top-3 left-0 right-0 z-[100] flex lg:hidden items-center justify-center px-3">
        <div className="flex items-stretch h-[48px] gap-1.5 w-full">

          {/* Left: Logo segment — rounded left */}
          <Link
            to="/"
            className="px-4 flex items-center bg-[#1a1a1a] border border-[#2d2d2d] rounded-l-full rounded-r-xl hover:bg-[#222] transition-colors shrink-0"
          >
            <img src="/logo-white2.svg" alt="2DAWN" className="h-6 w-auto" />
          </Link>

          {/* Center: Dark nav segment with quick link + menu toggle */}
          <div className="flex items-stretch justify-center bg-[#1a1a1a] border border-[#2d2d2d] rounded-xl text-white text-xs sm:text-sm font-light flex-1 px-1.5 min-w-0">
            <Link
              to="/events"
              onClick={() => { setIsOpen(false); setProfileDropdownOpen(false) }}
              className="flex-1 px-2 flex items-center justify-center text-white hover:text-white/80 transition-colors whitespace-nowrap"
            >
              Events
            </Link>
            <div className="w-px bg-[#2d2d2d] my-2.5 self-stretch shrink-0" />
            <button
              type="button"
              onClick={() => { setIsOpen(!isOpen); setProfileDropdownOpen(false) }}
              className="flex-1 px-2 flex items-center justify-center gap-1.5 text-white hover:text-white/80 transition-colors whitespace-nowrap"
            >
              {isOpen ? <X className="w-3.5 h-3.5 shrink-0" /> : <Menu className="w-3.5 h-3.5 shrink-0" />}
              <span>Menu</span>
            </button>
          </div>

          {/* Right: Sign in / Account segment — rounded right */}
          <div className="flex items-stretch shrink-0">
            {!isAuthenticated ? (
              <Link
                to="/organizer/login"
                onClick={() => setIsOpen(false)}
                className="px-4 flex items-center bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-semibold text-xs sm:text-sm rounded-xl rounded-r-full transition-colors whitespace-nowrap"
              >
                Sign in
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => { setProfileDropdownOpen(!profileDropdownOpen); setIsOpen(false) }}
                className="px-4 flex items-center gap-1.5 bg-white hover:bg-gray-100 text-[#1a1a1a] font-semibold text-xs sm:text-sm rounded-xl rounded-r-full border border-[#e4e4e4] transition-colors whitespace-nowrap"
              >
                <span>Account</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${profileDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            )}
          </div>

        </div>

        {/* Mobile Account Dropdown */}
        {isAuthenticated && profileDropdownOpen && (
          <div className="absolute top-[calc(100%+8px)] right-3 w-56 bg-[#1a1b1c] border border-[#2a2a2a] rounded-2xl p-1 z-50 shadow-2xl">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setProfileDropdownOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#b0b0b0] hover:text-white hover:bg-white/5 transition-colors"
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            ))}
            <div className="border-t border-[#2a2a2a] my-1" />
            {otherItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setProfileDropdownOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#b0b0b0] hover:text-white hover:bg-white/5 transition-colors"
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            ))}
            <div className="border-t border-[#2a2a2a] my-1" />
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              Logout
            </button>
          </div>
        )}

        {/* Mobile dropdown panel */}
        {isOpen && (
          <div className="absolute top-[calc(100%+8px)] left-4 right-4 bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden shadow-2xl z-50">
            <div className="p-1">
              <p className="px-3 py-2 text-xs font-bold text-[#555] uppercase tracking-widest">Navigation</p>
              <Link to="/" onClick={() => setIsOpen(false)} className="block px-3 py-3 text-base text-white hover:bg-white/5 rounded-xl transition-colors">
                Home
              </Link>
              <Link to="/events" onClick={() => setIsOpen(false)} className="block px-3 py-3 text-base text-white hover:bg-white/5 rounded-xl transition-colors">
                Discover events
              </Link>
              <Link to="/find-tickets" onClick={() => setIsOpen(false)} className="block px-3 py-3 text-base text-white hover:bg-white/5 rounded-xl transition-colors">
                Find my tickets
              </Link>
              <div className="border-t border-[#2a2a2a] my-1" />
              <a
                href="#pricing"
                onClick={handlePricingClick}
                className="block px-3 py-3 text-base text-white hover:bg-white/5 rounded-xl transition-colors cursor-pointer"
              >
                Pricing
              </a>

              {!isAuthenticated ? (
                <>
                  <div className="border-t border-[#2a2a2a] my-1" />
                  <Link to="/organizer/login" onClick={() => setIsOpen(false)} className="block px-3 py-3 text-base text-white hover:bg-white/5 rounded-xl transition-colors">
                    Create event
                  </Link>
                  <Link
                    to="/organizer/login"
                    onClick={() => setIsOpen(false)}
                    className="block mx-1 mt-1 mb-1 px-3 py-3 text-base font-semibold text-center text-[#1a1a1a] bg-white hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  <div className="border-t border-[#2a2a2a] my-1" />
                  <p className="px-3 py-2 text-xs font-bold text-[#555] uppercase tracking-widest">Account</p>
                  {navItems.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-3 py-3 text-sm text-[#b0b0b0] hover:text-white hover:bg-white/5 rounded-xl transition-colors"
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </Link>
                  ))}
                  <div className="border-t border-[#2a2a2a] my-1" />
                  {otherItems.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-3 py-3 text-sm text-[#b0b0b0] hover:text-white hover:bg-white/5 rounded-xl transition-colors"
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </Link>
                  ))}
                  <div className="border-t border-[#2a2a2a] my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-3 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    Logout
                  </button>
                </>
              )}
            </div>
          </div>
        )}

      </header>

      {/* Spacer so page content doesn't hide under fixed header */}
      <div className="h-20" />
    </>
  )
}

export default Header
