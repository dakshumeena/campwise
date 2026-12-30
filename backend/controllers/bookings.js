const Booking = require('../models/booking');
const bookings = require('../services/bookings');
const ExpressError = require('../utils/ExpressError');

const details = query => query.populate('campground', 'title location images author checkInTime checkOutTime isActive')
  .populate('user', 'username fullName email phone').lean();

exports.quote = async (req, res) => {
  res.json({ success: true, data: await bookings.quote(req.params.id, req.user._id, req.query) });
};

exports.create = async (req, res) => {
  const booking = await bookings.create(req.params.id, req.user._id, req.body);
  res.status(201).json({ success: true, data: { _id: booking.id, bookingReference: booking.bookingReference, status: booking.status } });
};

exports.mine = async (req, res) => {
  await bookings.expireHolds({ user: req.user._id });
  const rows = await details(Booking.find({ user: req.user._id }).sort({ createdAt: -1 }));
  res.json({ success: true, data: rows.map(bookings.present) });
};

exports.show = async (req, res) => {
  await bookings.expireHolds({ _id: req.params.bookingId });
  const row = await details(Booking.findById(req.params.bookingId));
  if (!row || !(row.user?._id.equals(req.user._id) || row.campground?.author?.equals(req.user._id))) {
    throw new ExpressError('Booking not found.', 404);
  }
  res.json({ success: true, data: bookings.present(row) });
};

exports.action = action => async (req, res) => {
  const booking = await bookings.change(req.params.bookingId, req.user._id, action);
  res.json({ success: true, data: { _id: booking.id, status: booking.status } });
};
