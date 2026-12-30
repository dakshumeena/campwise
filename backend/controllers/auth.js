const passport = require('passport');
const User = require('../models/user');
const { token } = require('../middleware/api');

function currentUser(req, res) {
  const user = req.user;
  const profile = user ? {
    id: user.id,
    favorites: user.favorites || [],
    username: user.username,
    email: user.email,
    fullName: user.fullName || '',
    phone: user.phone || '',
  } : null;
  res.json({ success: true, data: { user: profile, csrfToken: token(req) } });
}

function signIn(req, res, next, user) {
  // Passport regenerates the session on login. Issue a token for the new session.
  req.logIn(user, error => {
    if (error) return next(error);
    currentUser(req, res);
  });
}

async function register(req, res, next) {
  const { username, email, password } = req.body;
  const user = await User.register(new User({ username, email }), password);
  res.status(201);
  signIn(req, res, next, user);
}

function login(req, res, next) {
  passport.authenticate('local', (error, user) => {
    if (error) return next(error);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Incorrect username or password.' });
    }
    signIn(req, res, next, user);
  })(req, res, next);
}

async function profile(req, res) {
  req.user.set(req.body);
  await req.user.save();
  currentUser(req, res);
}

function logout(req, res, next) {
  req.logout(error => {
    if (error) return next(error);
    req.session.destroy(error => {
      if (error) return next(error);
      res.clearCookie('connect.sid', { path: '/' });
      res.json({ success: true, data: { user: null } });
    });
  });
}

module.exports = { currentUser, register, login, profile, logout };
