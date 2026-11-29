'use strict';

/**
 * Lightweight in-memory sliding window rate limiter middleware.
 * Zero external dependencies.
 *
 * @param {object} options
 * @param {number} options.windowMs - Time window in milliseconds (default: 15 minutes)
 * @param {number} options.max - Maximum requests allowed in the window (default: 10)
 * @param {string} options.message - Error message returned on 429
 * @param {function} [options.keyGenerator] - Function to determine rate limit key (default: client IP)
 */
function createRateLimiter(options = {}) {
  const windowMs = options.windowMs || 15 * 60 * 1000;
  const max = options.max || 10;
  const message = options.message || 'Too many requests. Please try again later.';
  const keyGenerator = options.keyGenerator || ((req) => {
    return (
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.headers['x-real-ip'] ||
      req.socket?.remoteAddress ||
      'unknown'
    );
  });

  const hits = new Map();
  const MAX_TRACKED_IPS = 10000;

  // Periodic cleanup every 5 minutes to prevent memory leaks
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hits.entries()) {
      const valid = timestamps.filter((t) => now - t < windowMs);
      if (valid.length === 0) {
        hits.delete(key);
      } else {
        hits.set(key, valid);
      }
    }
  }, 5 * 60 * 1000);

  if (cleanupInterval.unref) {
    cleanupInterval.unref();
  }

  return function rateLimitMiddleware(req, res, next) {
    // Skip OPTIONS preflight requests
    if (req.method === 'OPTIONS') return next();

    const key = keyGenerator(req);
    const now = Date.now();
    const timestamps = (hits.get(key) || []).filter((t) => now - t < windowMs);

    if (timestamps.length >= max) {
      const retryAfterSeconds = Math.ceil(windowMs / 1000);
      res.setHeader('Retry-After', retryAfterSeconds);
      return res.status(429).json({
        ok: false,
        error: message,
        retryAfter: retryAfterSeconds,
      });
    }

    timestamps.push(now);

    // Safeguard against map bloat
    if (hits.size >= MAX_TRACKED_IPS && !hits.has(key)) {
      const firstKey = hits.keys().next().value;
      if (firstKey) hits.delete(firstKey);
    }

    hits.set(key, timestamps);
    next();
  };
}

module.exports = { createRateLimiter };
