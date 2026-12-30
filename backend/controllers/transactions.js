const Booking = require('../models/booking');
const Campground = require('../models/campground');
const ExpressError = require('../utils/ExpressError');
const invoice = require('../services/invoice');

const transactions = scope => Booking.find({ ...scope, paidAt: { $ne: null } })
  .select('bookingReference stayTitle campground paidAt status totalPrice refundStatus refundId refundedAt')
  .populate('campground', 'title').sort({ paidAt: -1 }).lean();

exports.history = async (req, res) => {
  const rows = await transactions({ user: req.user._id }).select('+razorpayPaymentId');
  res.json({ success: true, data: rows });
};

exports.invoice = async (req, res) => {
  const row = await Booking.findOne({ _id: req.params.bookingId, user: req.user._id, paidAt: { $ne: null } })
    .select('+razorpayPaymentId +razorpayOrderId').populate('campground', 'title').populate('user', 'email');
  if (!row) throw new ExpressError('Invoice unavailable.', 404);
  res.attachment('CampWise-' + row.id + '.pdf');
  invoice(row, res);
};

exports.earnings = async (req, res) => {
  const ids = await Campground.distinct('_id', { author: req.user._id });
  const rows = await transactions({ campground: { $in: ids } });
  const totals = { gross: 0, refunded: 0, outstanding: 0, net: 0 };
  for (const row of rows) {
    const amount = Math.round(row.totalPrice * 100);
    totals.gross += amount;
    if (row.refundStatus === 'REFUNDED') totals.refunded += amount;
    else if (row.status === 'CONFIRMED' && !row.refundStatus) totals.net += amount;
    else totals.outstanding += amount;
  }
  for (const key of Object.keys(totals)) totals[key] /= 100;
  res.json({ success: true, data: { totals, rows } });
};
