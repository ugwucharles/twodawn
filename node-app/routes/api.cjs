const express = require('express');
const { listPublishedEventsFiltered } = require('../models/eventModel.cjs');
const { getPublicUrl, getImageUrl, getTopSellingEvents } = require('../services/eventPublicService.cjs');
const { buildEventFiltersFromQuery } = require('../lib/filtering.cjs');
const { sendOwnerAlert } = require('../services/emailService.cjs');
const { getCoarseRequestLocation } = require('../lib/requestLocation.cjs');
const { logActivity } = require('../models/adminModel.cjs');

const recentVisits = new Map();

function cleanUserAgent(ua) {
  if (!ua) return 'Unknown Device';
  if (/iphone/i.test(ua)) return 'Mobile (iPhone / iOS)';
  if (/ipad/i.test(ua)) return 'Tablet (iPad)';
  if (/android.*mobile/i.test(ua)) return 'Mobile (Android)';
  if (/android/i.test(ua)) return 'Tablet (Android)';
  if (/windows/i.test(ua)) return 'Desktop (Windows)';
  if (/macintosh|mac os x/i.test(ua)) return 'Desktop (macOS)';
  if (/linux/i.test(ua)) return 'Desktop (Linux)';
  return 'Desktop / Mobile';
}

function cleanReferrer(ref) {
  if (!ref) return 'Direct / Link';
  try {
    const url = new URL(ref);
    const host = url.hostname.toLowerCase();
    if (host.includes('twodawn')) return 'Internal Navigation';
    if (host.includes('instagram')) return 'Instagram';
    if (host.includes('t.co') || host.includes('twitter') || host.includes('x.com')) return 'Twitter / X';
    if (host.includes('facebook')) return 'Facebook';
    if (host.includes('tiktok')) return 'TikTok';
    if (host.includes('google')) return 'Google Search';
    if (host.includes('whatsapp')) return 'WhatsApp';
    if (host.includes('linkedin')) return 'LinkedIn';
    return url.hostname;
  } catch (_) {
    return ref;
  }
}

function isBot(ua) {
  if (!ua) return false;
  return /bot|crawler|spider|crawling|googlebot|bingbot|yandex|slurp|duckduckbot|baiduspider|facebookexternalhit|twitterbot|rogerbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest|slackbot|vkshare|w3c_validator/i.test(ua);
}

function createApiRouter() {
  const router = express.Router();

  // GET /api/v1/events - read-only public API
  router.get('/events', async (req, res) => {
    try {
      console.log('API /events called');
      const limit = Math.min(parseInt(req.query.limit || '50', 10), 100);
      const offset = 0;

      console.log('Fetching events without filters, limit:', limit);
      const events = await listPublishedEventsFiltered({}, { limit, offset });
      console.log('Events fetched:', events.length);

      const items = events.map((event) => ({
        id: event.id,
        title: event.title,
        venue: event.venue,
        starts_at: event.starts_at,
        ends_at: event.ends_at,
        price: event.price ? Number(event.price) : 0,
        url: getPublicUrl(event),
        image_url: getImageUrl(event),
        image_path: event.image_path,
        description: event.description,
        capacity: event.capacity,
        ticket_types: event.ticket_types,
        organizer_username: event.organizer_username || null,
        organizer_name: event.organizer_name || null,
        state: event.state,
      }));

      return res.json({ ok: true, events: items });
    } catch (error) {
      console.error('API events error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch events', message: error.message });
    }
  });

  // GET /api/v1/events/recent - read-only public API for recent events
  router.get('/events/recent', async (req, res) => {
    try {
      const { getRecentEvents } = require('../services/eventPublicService.cjs');
      const page = {
        limit: req.query.limit ? parseInt(req.query.limit, 10) : 12,
        offset: 0,
      };
      const events = await getRecentEvents(page);
      return res.json({ ok: true, events });
    } catch (error) {
      console.error('API recent events error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch recent events' });
    }
  });

  // GET /api/v1/events/top-selling - top selling upcoming events
  router.get('/events/top-selling', async (req, res) => {
    try {
      const { getTopSellingEvents } = require('../services/eventPublicService.cjs');
      const limit = Math.min(parseInt(req.query.limit || '6', 10), 20);
      const filters = buildEventFiltersFromQuery(req.query);
      console.log('API /events/top-selling called with filters:', filters);
      const events = await getTopSellingEvents({ limit, filters });
      return res.json({ ok: true, events });
    } catch (error) {
      console.error('API top-selling events error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch top selling events' });
    }
  });

  // GET /api/v1/events/:id - read-only public API for a single event
  router.get('/events/:id', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id, 10);
      if (isNaN(eventId)) {
        return res.status(400).json({ ok: false, error: 'Invalid event ID' });
      }

      // Check if we have a findEventById function exported
      const { findEventById } = require('../models/eventModel.cjs');
      const event = await findEventById(eventId);

      if (!event || !event.is_published) {
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }

      const item = {
        id: event.id,
        title: event.title,
        venue: event.venue,
        state: event.state,
        starts_at: event.starts_at,
        ends_at: event.ends_at,
        price: event.price ? Number(event.price) : 0,
        url: getPublicUrl(event),
        image_url: getImageUrl(event),
        image_path: event.image_path,
        description: event.description,
        capacity: event.capacity,
        must_know: event.must_know,
        ticket_types: event.ticket_types,
        organizer_username: event.organizer_username || null,
        organizer_name: event.organizer_name || null,
      };

      return res.json({ ok: true, event: item });
    } catch (error) {
      console.error('API event error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch event' });
    }
  });

  // POST /api/v1/track-visit - Track visitor and alert owner
  router.post('/track-visit', async (req, res) => {
    try {
      const ua = req.headers['user-agent'] || '';
      if (isBot(ua)) {
        return res.json({ ok: true, skipped: 'bot' });
      }

      const path = String(req.body?.path || '/').slice(0, 200);
      const rawReferrer = String(req.body?.referrer || '');
      const referrer = cleanReferrer(rawReferrer);
      const device = cleanUserAgent(ua);
      const location = getCoarseRequestLocation(req);

      // Rate-limiting key: combination of IP & location to avoid flooding inbox
      const forwarded = req.headers['x-forwarded-for'];
      const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0] : req.socket?.remoteAddress) || 'unknown';
      const rateKey = `${ip}_${location}`;

      const now = Date.now();
      const lastVisit = recentVisits.get(rateKey);

      // Suppress email if same visitor has already triggered an alert in the last 30 minutes
      const shouldEmail = !lastVisit || (now - lastVisit > 30 * 60 * 1000);
      recentVisits.set(rateKey, now);

      // Clean up rate-limit cache if it grows too large
      if (recentVisits.size > 2000) {
        for (const [k, time] of recentVisits.entries()) {
          if (now - time > 60 * 60 * 1000) recentVisits.delete(k);
        }
      }

      // Record in activity log
      logActivity('site_visit', 'visitor', null, { path, location, device, referrer }, null).catch(() => {});

      if (shouldEmail) {
        const timeWAT = new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short' });
        sendOwnerAlert({
          subject: `New visitor from ${location !== 'Location unavailable' ? location : 'Nigeria'}`,
          heading: '👀 New Visitor on 2DAWN',
          details: [
            { label: 'Page Visited', value: path },
            { label: 'Estimated Location', value: location },
            { label: 'Traffic Source', value: referrer },
            { label: 'Device / Browser', value: device },
            { label: 'Time (WAT)', value: timeWAT },
          ]
        }).catch(err => console.error('Failed to send visitor alert email:', err.message));
      }

      return res.json({ ok: true });
    } catch (error) {
      console.error('Track visit error:', error);
      return res.json({ ok: true });
    }
  });

  return router;
}

module.exports = {
  createApiRouter,
};
