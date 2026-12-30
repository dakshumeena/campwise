const router = require('express').Router();
const { requireUser, token } = require('../middleware/api');
const validate = require('../validations/auth');
const auth = require('../controllers/auth');

router.get('/csrf-token', (req, res) => {
  res.json({ success: true, data: { csrfToken: token(req) } });
});
router.get('/me', auth.currentUser);
router.post('/register', validate('register'), auth.register);
router.post('/login', validate('login'), auth.login);
router.patch('/profile', requireUser, validate('profile'), auth.profile);
router.post('/logout', requireUser, auth.logout);

module.exports = router;
