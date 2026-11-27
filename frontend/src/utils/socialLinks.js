export function sanitizeSocialValue(raw, platform) {
  let value = String(raw || '').trim();
  if (!value) return '';

  if (platform === 'instagram') {
    return value
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
      .replace(/^@+/, '')
      .split(/[/?#]/)[0]
      .trim();
  }

  if (platform === 'twitter') {
    return value
      .replace(/^https?:\/\/(www\.)?(twitter\.com|x\.com)\//i, '')
      .replace(/^@+/, '')
      .split(/[/?#]/)[0]
      .trim();
  }

  if (platform === 'whatsapp') {
    return value
      .replace(/^https?:\/\/(wa\.me|api\.whatsapp\.com\/send\?phone=)\/?/i, '')
      .trim();
  }

  return value;
}

export function parseSocialList(raw, platform) {
  if (raw === null || raw === undefined) return [];

  let items = [];
  if (Array.isArray(raw)) {
    items = raw;
  } else {
    const str = String(raw).trim();
    if (!str) return [];
    if (str.startsWith('[')) {
      try {
        const parsed = JSON.parse(str);
        items = Array.isArray(parsed) ? parsed : [str];
      } catch {
        items = [str];
      }
    } else if (str.includes(',')) {
      items = str.split(',');
    } else {
      items = [str];
    }
  }

  const seen = new Set();
  const result = [];
  for (const item of items) {
    const cleaned = sanitizeSocialValue(item, platform);
    if (!cleaned) continue;
    const key = platform === 'whatsapp' ? cleaned.replace(/\s+/g, '') : cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

export function buildWhatsAppUrl(number) {
  const digits = String(number || '').replace(/[^\d]/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits}`;
}
