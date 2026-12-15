import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

function Footer() {
  const currentYear = new Date().getFullYear();
  const location = useLocation();
  const navigate = useNavigate();

  const scrollToSection = (e, id) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 160);
    }
  };

  return (
    <footer className="relative bg-[#070709] text-zinc-400 border-t border-zinc-800/80 w-full mt-auto overflow-hidden">
      {/* Subtle top purple glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[140px] bg-[#7c3aed]/15 blur-3xl rounded-full" />

      <div className="relative max-w-6xl md:max-w-7xl mx-auto px-4 md:px-6 lg:px-10 pt-16 pb-10">
        {/* Top Row: Brand + 3 Navigation Columns */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-zinc-800/80">
          {/* Brand Column */}
          <div className="md:col-span-5 flex flex-col justify-between space-y-6">
            <div>
              <Link to="/" className="inline-flex items-center mb-4">
                <img
                  src="/logo-white2.svg"
                  alt="2DAWN"
                  className="h-8 w-auto opacity-95 hover:opacity-100 transition-opacity"
                />
              </Link>
              <p className="text-sm text-zinc-400 leading-relaxed max-w-sm">
                Nigeria&apos;s direct ticketing plug for concerts, raves, and cultural nights — built for seamless entry and instant organizer payouts.
              </p>
            </div>

            <div className="inline-flex items-center gap-2.5 self-start px-3 py-1.5 rounded-full bg-zinc-900/90 border border-zinc-800 text-[11px] font-mono text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Lagos &bull; Abuja &bull; Nationwide</span>
            </div>
          </div>

          {/* Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {/* Explore */}
            <div>
              <h3 className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-500 mb-4">
                Explore
              </h3>
              <ul className="space-y-2.5 text-sm font-medium">
                <li>
                  <Link to="/events" className="text-zinc-300 hover:text-white transition-colors">
                    Discover Events
                  </Link>
                </li>
                <li>
                  <Link to="/find-tickets" className="text-zinc-300 hover:text-white transition-colors">
                    Find My Tickets
                  </Link>
                </li>
                <li>
                  <a
                    href="#portfolio"
                    onClick={(e) => scrollToSection(e, 'portfolio')}
                    className="text-zinc-300 hover:text-white transition-colors cursor-pointer"
                  >
                    Hosted Portfolio
                  </a>
                </li>
                <li>
                  <Link to="/events/recent" className="text-zinc-300 hover:text-white transition-colors">
                    Past Archive
                  </Link>
                </li>
              </ul>
            </div>

            {/* Organizers */}
            <div>
              <h3 className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-500 mb-4">
                Organizers
              </h3>
              <ul className="space-y-2.5 text-sm font-medium">
                <li>
                  <Link to="/organizer/register" className="text-zinc-300 hover:text-white transition-colors">
                    Host an Event
                  </Link>
                </li>
                <li>
                  <Link to="/organizer/login" className="text-zinc-300 hover:text-white transition-colors">
                    Organizer Login
                  </Link>
                </li>
                <li>
                  <a
                    href="#pricing"
                    onClick={(e) => scrollToSection(e, 'pricing')}
                    className="text-zinc-300 hover:text-white transition-colors cursor-pointer"
                  >
                    Pricing (7% + ₦100)
                  </a>
                </li>
                <li>
                  <Link to="/organizer/scanner" className="text-zinc-300 hover:text-white transition-colors">
                    QR Door Scanner
                  </Link>
                </li>
              </ul>
            </div>

            {/* Connect */}
            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-500 mb-4">
                Connect
              </h3>
              <ul className="space-y-2.5 text-sm font-medium">
                <li>
                  <a
                    href="https://instagram.com/2dawn.tix"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition-colors"
                  >
                    <span>Instagram</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:partner@2dawn.co"
                    className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition-colors"
                  >
                    <span>partner@2dawn.co</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Oversized Editorial Wordmark + Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs font-mono text-zinc-500">
            &copy; {currentYear} 2DAWN EXPERIENCE VENTURES. All rights reserved.
          </p>
          <p className="text-xs font-mono text-zinc-600">
            Built for Nigerian nightlife &amp; live culture.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
