// src/utils/price.js
export function getEventPath(event) {
  if (!event) return '/events';
  if (event.use_custom_slug && event.slug) {
    return `/event/${event.slug}`;
  }
  if (event.url) {
    try {
      const parsed = new URL(event.url);
      if (parsed.pathname && parsed.pathname !== '/') {
        return parsed.pathname;
      }
    } catch (_) {
      if (String(event.url).startsWith('/')) return event.url;
    }
  }
  return `/events/${event.id}`;
}

export function isFreeEvent(event) {
  if (!event) return false;
  if (event.price && Number(event.price) > 0) return false;
  const paidTypes = (event.ticket_types || []).filter(t => Number(t.price) > 0);
  return paidTypes.length === 0;
}

export function formatPrice(event) {
  // If a direct price is set and greater than zero, use it
  if (event.price && event.price > 0) {
    return `₦${Number(event.price).toLocaleString()}`;
  }
  // Otherwise, derive from ticket types
  const ticketTypes = (event.ticket_types || []).filter(t => Number(t.price) > 0);
  if (ticketTypes.length === 0) {
    return 'Free';
  }
  const prices = ticketTypes.map(t => Number(t.price));
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (min === max) {
    return `₦${min.toLocaleString()}`;
  }
  return `₦${min.toLocaleString()} – ₦${max.toLocaleString()}`;
}

export function getEventImage(event) {
  if (event.image_url) {
    return event.image_url;
  }
  return '/placeholder-event.jpg';
}
