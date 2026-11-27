import { MessageCircle, ArrowUpRight } from 'lucide-react';
import { buildWhatsAppUrl, parseSocialList } from '../utils/socialLinks';

function InstagramIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function OrganizerSocialPills({ socials, instagram, whatsapp, twitter, className = '' }) {
  const igList = parseSocialList(socials?.instagram ?? instagram, 'instagram');
  const twList = parseSocialList(socials?.twitter ?? twitter, 'twitter');
  const waList = parseSocialList(socials?.whatsapp ?? whatsapp, 'whatsapp');

  if (igList.length === 0 && twList.length === 0 && waList.length === 0) {
    return null;
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {igList.map((handle) => (
        <a
          key={`ig-${handle.toLowerCase()}`}
          href={`https://instagram.com/${encodeURIComponent(handle)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-pink-500/10 via-fuchsia-500/10 to-amber-500/10 border border-pink-200/80 text-pink-700 hover:border-pink-400 hover:from-pink-500 hover:via-fuchsia-500 hover:to-amber-500 hover:text-white transition-all duration-200 shadow-xs"
        >
          <InstagramIcon className="w-3.5 h-3.5 shrink-0" />
          <span>@{handle}</span>
          <ArrowUpRight className="w-3 h-3 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </a>
      ))}

      {twList.map((handle) => (
        <a
          key={`tw-${handle.toLowerCase()}`}
          href={`https://x.com/${encodeURIComponent(handle)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-900/[0.04] border border-gray-200 text-gray-800 hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-all duration-200 shadow-xs"
        >
          <span className="text-[11px] font-bold leading-none">𝕏</span>
          <span>@{handle}</span>
          <ArrowUpRight className="w-3 h-3 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </a>
      ))}

      {waList.map((number) => {
        const waUrl = buildWhatsAppUrl(number);
        if (!waUrl) return null;
        return (
          <a
            key={`wa-${number}`}
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 border border-emerald-200/80 text-emerald-700 hover:bg-emerald-500 hover:text-white hover:border-emerald-500 transition-all duration-200 shadow-xs"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{number}</span>
            <ArrowUpRight className="w-3 h-3 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </a>
        );
      })}
    </div>
  );
}

export default OrganizerSocialPills;
