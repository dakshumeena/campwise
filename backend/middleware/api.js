const ExpressError = require('../utils/ExpressError');
const { randomBytes } = require('node:crypto');

const developmentOrigins = ['http://localhost:5173', 'http://localhost:4173'];
const allowed = new Set(process.env.NODE_ENV === 'production' ? [] : developmentOrigins);
if (process.env.FRONTEND_ORIGIN) allowed.add(new URL(process.env.FRONTEND_ORIGIN).origin);

function origins(req, res, next) {
  const origin = req.get('Origin');
  res.vary('Origin');
  if (origin && origin !== req.protocol + '://' + req.get('host')) {
    if (!allowed.has(origin)) {
      return res.status(403).json({ success: false, message: 'Origin not allowed.' });
    }
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Credentials', 'true');
  }
  if (req.method === 'OPTIONS') {
    res.set('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');
    res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE');
    return res.sendStatus(204);
  }
  next();
}

function csrf(req, res, next) {
  res.set('Cache-Control', 'no-store');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
      (!req.session.csrfToken || req.get('X-CSRF-Token') !== req.session.csrfToken)) {
    return res.status(403).json({
      success: false, code: 'CSRF', message: 'Your session changed. Please try again.',
    });
  }
  next();
}

function token(req) {
  return req.session.csrfToken ||= randomBytes(32).toString('hex');
}

function requireUser(req, res, next) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Please sign in first.' });
  }
  next();
}

function apiError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 11000 || error.name === 'UserExistsError') {
    if (error.keyPattern?.occupiedNights || error.keyPattern?.checkIn || error.keyPattern?.bookingReference) {
      return res.status(409).json({ success: false, message: 'Duplicate request or dates no longer available.' });
    }
    const message = error.keyPattern?.campground ? 'You already reviewed this campground.' :
      'That username or email is already in use.';
    return res.status(409).json({ success: false, message });
  }
  const status = error.status || error.statusCode || 500;
  const message = error instanceof ExpressError ? error.message :
    status >= 500 ? 'Unable to complete your request.' : 'Invalid request.';
  res.status(status).json({ success: false, message });
}

module.exports = { origins, csrf, token, requireUser, apiError };
