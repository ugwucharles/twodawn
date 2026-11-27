function sanitizeHandle(raw, platform) {
  let value = String(raw || '').trim();
  if (!value) return '';

  if (platform === 'instagram') {
    value = value
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
      .replace(/^@+/, '')
      .split(/[/?#]/)[0]
      .trim();
    return value;
  }

  if (platform === 'twitter') {
    value = value
      .replace(/^https?:\/\/(www\.)?(twitter\.com|x\.com)\//i, '')
      .replace(/^@+/, '')
      .split(/[/?#]/)[0]
      .trim();
    return value;
  }

  if (platform === 'whatsapp') {
    value = value
      .replace(/^https?:\/\/(wa\.me|api\.whatsapp\.com\/send\?phone=)\/?/i, '')
      .trim();
    return value;
  }

  return value;
}

function parseSocialList(raw, platform) {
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
      } catch (_err) {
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
    const cleaned = sanitizeHandle(item, platform);
    if (!cleaned) continue;
    const key = platform === 'whatsapp' ? cleaned.replace(/\s+/g, '') : cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

function serializeSocialList(raw, platform) {
  const list = parseSocialList(raw, platform);
  if (list.length === 0) return null;
  if (list.length === 1) return list[0];
  return JSON.stringify(list);
}

function buildOrganizerSocials(row = {}) {
  return {
    instagram: parseSocialList(row.instagram_handle ?? row.organizer_instagram ?? row.seller_instagram, 'instagram'),
    whatsapp: parseSocialList(row.whatsapp_number ?? row.organizer_whatsapp ?? row.seller_whatsapp, 'whatsapp'),
    twitter: parseSocialList(row.twitter_handle ?? row.organizer_twitter ?? row.seller_twitter, 'twitter'),
  };
}

module.exports = {
  sanitizeHandle,
  parseSocialList,
  serializeSocialList,
  buildOrganizerSocials,
};
