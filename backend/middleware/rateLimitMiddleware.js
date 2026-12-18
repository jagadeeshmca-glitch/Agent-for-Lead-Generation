const buckets = new Map();

function rateLimitMiddleware(req, res, next) {
  const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 60000);
  const maxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS || 60);
  const key = req.ip || req.headers['x-forwarded-for'] || 'unknown';
  const now = Date.now();

  let entry = buckets.get(key);
  if (!entry || now - entry.windowStart > windowMs) {
    entry = { windowStart: now, count: 1 };
    buckets.set(key, entry);
    return next();
  }

  entry.count += 1;
  if (entry.count > maxRequests) {
    return res.status(429).json({
      success: false,
      message: 'Too many requests. Please slow down and try again shortly.'
    });
  }

  return next();
}

module.exports = rateLimitMiddleware;