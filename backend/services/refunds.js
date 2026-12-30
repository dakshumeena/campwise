const Booking = require('../models/booking');
const { razorpay } = require('./razorpay');
const ExpressError = require('../utils/ExpressError');

const closed = { $in: ['CANCELLED', 'EXPIRED'] };

// A signed event can arrive before the refund API response, or be redelivered later.
async function recordRefund(refund) {
  const state = new Map([['processed', 'REFUNDED'], ['failed', 'FAILED'], ['pending', 'PROCESSING']]).get(refund?.status);
  if (!state || typeof refund.payment_id !== 'string' || !/^rfnd_[a-zA-Z0-9]+$/.test(refund.id) ||
      refund.currency !== 'INR' || !Number.isSafeInteger(refund.amount)) {
    throw new ExpressError('Invalid refund details.', 400);
  }
  const booking = await Booking.findOne({ razorpayPaymentId: refund.payment_id, status: closed });
  if (!booking || refund.amount !== Math.round(booking.totalPrice * 100)) return false;
  const changes = { refundStatus: state, refundId: refund.id };
  if (state === 'REFUNDED') changes.refundedAt = new Date();
  await Booking.updateOne({
    _id: booking.id, refundId: { $in: [null, refund.id] },
    refundStatus: { $nin: state === 'PROCESSING' ? ['REFUNDED', 'FAILED'] : ['REFUNDED'] },
  }, { $set: changes });
  return true;
}

async function refundBooking(id) {
  const row = await Booking.findOne({ _id: id, status: closed, paidAt: { $ne: null },
    refundStatus: { $in: ['REQUESTED', 'PROCESSING', 'RETRY'] } }).select('+razorpayPaymentId');
  if (!row) return;
  const payment = row.razorpayPaymentId;
  const amount = Math.round(row.totalPrice * 100);
  const receipt = 'cw-' + row.id;
  try {
    const refund = await razorpay(client => {
      if (row.refundId) return client.payments.fetchRefund(payment, row.refundId);
      // Each SDK client is request-scoped. Retry ambiguous timeouts with the same body and key.
      client.api.rq.defaults.headers.common['X-Refund-Idempotency'] = receipt;
      return client.payments.refund(payment, { amount, receipt, speed: 'normal' });
    });
    if (refund.payment_id !== payment || refund.amount !== amount ||
        (row.refundId && refund.id !== row.refundId) || !await recordRefund(refund)) {
      throw new Error('Refund mismatch');
    }
  } catch {
    await Booking.updateOne({ _id: id, refundStatus: 'REQUESTED' }, { $set: { refundStatus: 'RETRY' } });
    console.warn('Refund needs reconciliation for booking', String(id));
  }
}

module.exports = { recordRefund, refundBooking };
