const { createHmac, timingSafeEqual } = require('node:crypto');
const { keys, razorpay } = require('../services/razorpay');
const Booking = require('../models/booking');
const { recordRefund, refundBooking } = require('../services/refunds');
const { expireHolds } = require('../services/bookings');
const ExpressError = require('../utils/ExpressError');

function checkSignature(body, signature, secret) {
  if (!secret || !body || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature) ||
      !timingSafeEqual(createHmac('sha256', secret).update(body).digest(), Buffer.from(signature, 'hex'))) {
    throw new ExpressError('Invalid payment signature.', 400);
  }
}

async function owned(req) {
  const scope = { _id: req.params.bookingId, user: req.user._id };
  await expireHolds(scope);
  const booking = await Booking.findOne(scope).select('+razorpayOrderId +razorpayPaymentId');
  if (!booking) throw new ExpressError('Booking not found.', 404);
  return booking;
}

exports.order = async (req, res) => {
  const booking = await owned(req);
  if (booking.status !== 'AWAITING_PAYMENT') throw new ExpressError('Booking is not awaiting payment.', 409);
  const { key } = keys();
  const amount = Math.round(booking.totalPrice * 100);
  if (!Number.isSafeInteger(amount) || amount < 100) throw new ExpressError('Minimum payment is INR 1.', 400);
  let orderId = booking.razorpayOrderId;
  if (!orderId) {
    const order = await razorpay(client => client.orders.create({ amount, currency: 'INR', receipt: booking.id }));
    if (!/^order_[a-zA-Z0-9]+$/.test(order?.id) || order.amount !== amount || order.currency !== 'INR') {
      throw new ExpressError('Invalid Razorpay order.', 500);
    }
    // Concurrent checkout attempts must only expose the single order that won the write.
    const scope = { _id: booking._id, status: 'AWAITING_PAYMENT', paymentDue: { $gt: new Date() } };
    await Booking.updateOne({ ...scope, razorpayOrderId: null }, { $set: { razorpayOrderId: order.id } });
    orderId = (await Booking.findOne(scope).select('+razorpayOrderId'))?.razorpayOrderId;
    if (!orderId) throw new ExpressError('Booking changed. Refresh and try again.', 409);
  }
  res.json({ success: true, data: { key, amount, currency: 'INR', order_id: orderId } });
};

async function settle(booking, paymentId) {
  if (typeof paymentId !== 'string' || !/^pay_[a-zA-Z0-9]+$/.test(paymentId)) {
    throw new ExpressError('Invalid payment ID.', 400);
  }
  if (booking.razorpayPaymentId === paymentId) {
    if (booking.status !== 'CONFIRMED') await refundBooking(booking.id);
    return booking.status;
  }
  const payment = await razorpay(client => client.payments.fetch(paymentId));
  if (payment.id !== paymentId || payment.order_id !== booking.razorpayOrderId ||
      payment.currency !== 'INR' || payment.amount !== Math.round(booking.totalPrice * 100) ||
      payment.status !== 'captured' || !payment.captured || payment.amount_refunded) {
    throw new ExpressError('Payment could not be confirmed. Refresh the booking before retrying.', 409);
  }
  const scope = { _id: booking._id, razorpayOrderId: payment.order_id };
  const paid = { paidAt: new Date(), razorpayPaymentId: paymentId };
  const result = await Booking.updateOne({ ...scope, status: 'AWAITING_PAYMENT',
    paymentDue: { $gt: paid.paidAt }, razorpayPaymentId: null },
    { $set: { ...paid, status: 'CONFIRMED' } });
  if (result.modifiedCount) return 'CONFIRMED';
  // Refund late captures without reclaiming released nights.
  await expireHolds(scope);
  await Booking.updateOne({ ...scope, status: { $in: ['EXPIRED', 'CANCELLED'] },
    razorpayPaymentId: null }, { $set: { ...paid, refundStatus: 'REQUESTED' } });
  const current = await Booking.findOne({ ...scope, razorpayPaymentId: paymentId });
  if (!current) throw new ExpressError('Payment needs manual review.', 409);
  if (current.status !== 'CONFIRMED') await refundBooking(booking.id);
  return current.status;
}

exports.verify = async (req, res) => {
  const booking = await owned(req);
  const { razorpay_order_id: order, razorpay_payment_id: id, razorpay_signature: signature } = req.body || {};
  if (![order, id, signature].every(value => typeof value === 'string' && value.trim())) {
    throw new ExpressError('Order ID, payment ID and signature are required.', 400);
  }
  if (order !== booking.razorpayOrderId) throw new ExpressError('Order mismatch.', 400);
  checkSignature(order + '|' + id, signature, keys().secret);
  const status = await settle(booking, id);
  res.json({ success: true, data: { status } });
};

exports.webhook = async (req, res) => {
  checkSignature(req.body, req.get('X-Razorpay-Signature'), process.env.RAZORPAY_WEBHOOK_SECRET);
  const event = JSON.parse(req.body.toString());
  if (['refund.created', 'refund.processed', 'refund.failed'].includes(event.event)) {
    await recordRefund(event.payload?.refund?.entity);
  }
  if (['payment.captured', 'order.paid'].includes(event.event)) {
    const payment = event.payload?.payment?.entity;
    if (typeof payment?.order_id === 'string') {
      const booking = await Booking.findOne({ razorpayOrderId: payment.order_id })
        .select('+razorpayOrderId +razorpayPaymentId');
      if (booking) await settle(booking, payment.id);
    }
  }
  res.sendStatus(200);
};
