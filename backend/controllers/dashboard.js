const Campground = require('../models/campground');
const Booking = require('../models/booking');
const Review = require('../models/review');

exports.index = async (req, res) => {
  const user = req.user._id;
  const [bookings, reviews, campgrounds, wishlist, payments] = await Promise.all([
    Booking.countDocuments({ user }),
    Review.countDocuments({ author: user }),
    Campground.countDocuments(Campground.active({ author: user })),
    Campground.countDocuments(Campground.active({ _id: { $in: req.user.favorites } })),
    Booking.countDocuments({ user, paidAt: { $ne: null } }),
  ]);
  res.json({ success: true, data: { bookings, reviews, campgrounds, wishlist, payments } });
};

exports.reviews = async (req, res) => {
  const reviews = await Review.find({ author: req.user._id })
    .populate('campground', 'title isActive').sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: reviews });
};

exports.listings = async (req, res) => {
  const listings = await Campground.find(Campground.active({ author: req.user._id }))
    .select('title images price location category avgRating reviewCount').sort({ _id: -1 }).lean();
  res.json({ success: true, data: listings });
};

const { present, expireHolds } = require('../services/bookings');
const { validate } = require('../validations/listings');
const Joi = require('joi');
const filter = Joi.object({ status: Joi.string().valid('PENDING', 'AWAITING_PAYMENT', 'EXPIRED', 'CONFIRMED', 'REJECTED', 'CANCELLED') });

exports.host = async (req, res) => {
  const { status } = validate(filter, req.query);
  const owned = await Campground.find({ author: req.user._id }).select('isActive').lean();
  const scope = { campground: { $in: owned.map(c => c._id) } };
  await expireHolds(scope);
  const match = status ? { ...scope, status: { $in: [status, status.toLowerCase()] } } : scope;
  const [totals, requests] = await Promise.all([
    Booking.aggregate([
      { $match: scope },
      { $group: { _id: { $toUpper: '$status' }, count: { $sum: 1 }, value: { $sum: '$totalPrice' } } },
    ]),
    Booking.find(match).populate('user', 'username fullName')
      .populate('campground', 'title images isActive').sort({ createdAt: -1 }).lean(),
  ]);
  const confirmed = totals.find(t => t._id === 'CONFIRMED');
  const stats = {
    campgrounds: owned.filter(c => c.isActive !== false).length,
    requests: totals.reduce((n, t) => n + t.count, 0),
    awaitingPayment: totals.find(t => t._id === 'AWAITING_PAYMENT')?.count || 0,
    pending: totals.find(t => t._id === 'PENDING')?.count || 0,
    confirmed: confirmed?.count || 0,
    value: confirmed?.value || 0,
  };
  res.json({ success: true, data: { stats, requests: requests.map(present) } });
};
