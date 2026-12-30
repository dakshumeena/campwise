const router = require('express').Router();
const dashboard = require('../controllers/dashboard');
const { requireUser } = require('../middleware/api');

router.get('/dashboard', requireUser, dashboard.index);
router.get('/dashboard/reviews', requireUser, dashboard.reviews);
router.get('/dashboard/campgrounds', requireUser, dashboard.listings);
router.get('/host', requireUser, dashboard.host);
module.exports = router;
