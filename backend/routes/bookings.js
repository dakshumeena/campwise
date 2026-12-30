const router = require('express').Router();
const { requireUser } = require('../middleware/api');
const { validateId } = require('../middleware/listings');
const bookings = require('../controllers/bookings');

router.param('id', validateId);
router.param('bookingId', validateId);
router.get('/campgrounds/:id/quote', requireUser, bookings.quote);
router.post('/campgrounds/:id/bookings', requireUser, bookings.create);
router.get('/bookings/me', requireUser, bookings.mine);
router.get('/bookings/:bookingId', requireUser, bookings.show);
const payments = require('../controllers/payments');
const transactions = require('../controllers/transactions');
router.get('/bookings/:bookingId/invoice', requireUser, transactions.invoice);
router.get('/dashboard/payments', requireUser, transactions.history);
router.get('/host/earnings', requireUser, transactions.earnings);
router.post('/bookings/:bookingId/order', requireUser, payments.order);
router.post('/bookings/:bookingId/verify', requireUser, payments.verify);
for (const action of ['approve', 'reject', 'cancel']) {
  router.patch('/bookings/:bookingId/' + action, requireUser, bookings.action(action));
}
module.exports = router;
