import { Link } from 'react-router-dom';
import { formatPrice, isFreeEvent, getEventPath } from '../utils/price';
import { getEventImage } from '../utils/image';

export default function EventCard({ event, badgeLabel = null, className = '' }) {
  const img = getEventImage(event);
  const isSoldOut = event.capacity !== null && event.capacity !== undefined && Number(event.capacity) <= 0;
  const isFree = isFreeEvent(event);

  const dateText = event.starts_at
    ? new Date(event.starts_at).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    : 'Date TBA';

  const timeText = event.starts_at
    ? new Date(event.starts_at).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    : null;

  const locationText =
    [event.venue || event.venue_name || event.location, event.state]
      .filter(Boolean)
      .join(', ') || 'Lagos, Nigeria';

  const topLeftLabel =
    badgeLabel ||
    event.category ||
    (event.state ? String(event.state).toUpperCase() : 'LIVE EVENT');

  return (
    <Link
      to={getEventPath(event)}
      className={`group relative rounded-2xl overflow-hidden aspect-[4/5] border border-zinc-800 hover:border-purple-500/60 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-end bg-zinc-950 ${className}`}
    >
      {/* Full Card Banner Image */}
      {img ? (
        <img
          src={img}
          alt={event.title}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
        />
      ) : (
        <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-purple-950/90 to-zinc-900 flex items-center justify-center text-5xl opacity-60">
          🎟️
        </div>
      )}

      {/* Dark Bottom Overlay */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{
          background:
            'linear-gradient(360deg, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.85) 34%, rgba(0,0,0,0.35) 70%, rgba(0,0,0,0.20) 100%)',
        }}
      />

      {/* Top Labels */}
      <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2 z-10 pointer-events-none">
        <span className="text-[11px] font-bold uppercase tracking-wider text-white drop-shadow-md bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-full border border-white/10">
          {topLeftLabel}
        </span>

        {isSoldOut ? (
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400 drop-shadow-md bg-black/70 px-2.5 py-1 rounded-full border border-rose-500/30">
            Sold Out
          </span>
        ) : (
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 drop-shadow-md bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded-full border border-emerald-500/30">
            On Sale
          </span>
        )}
      </div>

      {/* Text Sitting Over Flyer & Dark Overlay */}
      <div className="relative z-10 p-4 space-y-1.5 text-white">
        {/* Date & Time */}
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c084fc]">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span>{dateText}</span>
          {timeText && (
            <>
              <span>•</span>
              <span>{timeText}</span>
            </>
          )}
        </div>

        {/* Title */}
        <h3 className="font-bold text-white text-base group-hover:text-[#c084fc] transition-colors line-clamp-2 leading-snug drop-shadow-sm">
          {event.title}
        </h3>

        {/* Location / Venue */}
        <p className="text-xs text-white/75 flex items-center gap-1.5 truncate">
          <svg className="w-3.5 h-3.5 shrink-0 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="truncate">{locationText}</span>
        </p>

        {/* Footer / Price & Button */}
        <div className="pt-2.5 border-t border-white/15 flex items-center justify-between text-xs">
          <div>
            <span className="text-white/60 block text-[11px]">From</span>
            <strong className="text-sm font-extrabold text-[#c084fc]">
              {isFree ? 'Free Admission' : formatPrice(event)}
            </strong>
          </div>

          <span className="px-3.5 py-1.5 rounded-full bg-[#7c3aed] text-white font-bold text-xs group-hover:bg-[#6d28d9] transition-colors shadow-sm">
            Get Tickets →
          </span>
        </div>
      </div>
    </Link>
  );
}
