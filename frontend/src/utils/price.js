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
  if (Array.isArray(event.ticket_types) && event.ticket_types.length > 0) {
    return event.ticket_types.every((t) => Number(t.price || 0) <= 0);
  }
  return !(event.price && Number(event.price) > 0);
}

export function formatPrice(event) {
  if (!event) return 'Free';

  // Multiple ticket types always override the single base price
  if (Array.isArray(event.ticket_types) && event.ticket_types.length > 0) {
    const prices = event.ticket_types.map((t) => Math.max(0, Number(t.price) || 0));
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    if (max === 0) return 'Free';
    if (min === max) return `₦${min.toLocaleString()}`;
    if (min === 0) return `Free – ₦${max.toLocaleString()}`;
    return `₦${min.toLocaleString()} – ₦${max.toLocaleString()}`;
  }

  if (event.price && Number(event.price) > 0) {
    return `₦${Number(event.price).toLocaleString()}`;
  }

  return 'Free';
}

export function getEventImage(event) {
  if (event.image_url) {
    return event.image_url;
  }
  return '/placeholder-event.jpg';
}
