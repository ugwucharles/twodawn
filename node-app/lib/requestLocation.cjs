function cleanHeader(value) {
  if (Array.isArray(value)) value = value[0];
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    return decodeURIComponent(raw.replace(/\+/g, ' ')).replace(/\s+/g, ' ').trim();
  } catch (_) {
    return raw.replace(/\s+/g, ' ').trim();
  }
}

// Vercel derives these coarse values from the connecting network. We deliberately
// do not inspect, retain, or include the visitor's IP address in owner alerts.
function getCoarseRequestLocation(req) {
  const city = cleanHeader(req.headers['x-vercel-ip-city']);
  const region = cleanHeader(req.headers['x-vercel-ip-country-region']);
  const country = cleanHeader(req.headers['x-vercel-ip-country']);
  const label = [city, region, country].filter(Boolean).join(', ');

  return label || 'Location unavailable';
}

module.exports = { getCoarseRequestLocation };
