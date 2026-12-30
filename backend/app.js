require('./config/env');
const express = require('express');
const helmet = require('helmet');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo').default || require('connect-mongo');
const passport = require('passport');
const LocalStrategy = require('passport-local');
const User = require('./models/user');
const api = require('./middleware/api');

const app = express();
const production = process.env.NODE_ENV === 'production';
const { MONGO_URI, SESSION_SECRET } = process.env;
if (production && (!SESSION_SECRET || SESSION_SECRET.length < 32 || !MONGO_URI)) {
  throw new Error('Production requires MONGO_URI and a SESSION_SECRET of at least 32 characters.');
}
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
if (MONGO_URI) {
  mongoose.connect(MONGO_URI).catch(() => console.error('MongoDB connection failed. Check MONGO_URI.'));
}

app.use(helmet({
  contentSecurityPolicy: { directives: {
    'img-src': ["'self'", 'https:', 'data:', 'blob:'],
    'script-src': ["'self'", 'https://checkout.razorpay.com'],
    'form-action': ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
    'connect-src': ["'self'", 'https://*.razorpay.com'],
    'frame-src': ['https://www.openstreetmap.org', 'https://*.razorpay.com'],
    'upgrade-insecure-requests': production ? [] : null,
  } },
}));
app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { service: 'CampWise', status: 'ok' } });
});

app.locals.sessionStore = MONGO_URI ? MongoStore.create({ mongoUrl: MONGO_URI }) : undefined;
app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '128kb' }),
  require('./controllers/payments').webhook);
app.use('/api', api.origins, express.json({ limit: '32kb' }), session({
  secret: SESSION_SECRET || randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  store: app.locals.sessionStore,
  cookie: { sameSite: 'lax', maxAge: 7 * 86400000, httpOnly: true, secure: production },
}));
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());
app.use('/api', passport.initialize(), passport.session(), api.csrf);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/wishlist', require('./routes/wishlist'));
app.get('/api/home', require('./controllers/home'));
app.use('/api', require('./routes/bookings'));
app.use('/api', require('./routes/dashboard'));
app.use('/api/campgrounds', require('./routes/listings'));
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API route not found.' }));
app.use('/api', api.apiError);

// Serve the compiled React app and let React Router resolve browser refreshes.
const dist = path.resolve(__dirname, '../frontend/dist');
// SPA navigation retains the first document's policy when a guest opens checkout.
app.use(helmet.crossOriginOpenerPolicy({ policy: 'same-origin-allow-popups' }));
app.use(express.static(dist, { index: false }));
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(dist, 'index.html'), error => {
    if (error && !res.headersSent) res.status(503).send('Build the frontend with npm run build or start Vite.');
  });
});

module.exports = app;
