const Joi = require('joi');
const Booking = require('../models/booking');
const Campground = require('../models/campground');
const ExpressError = require('../utils/ExpressError');
const { validate } = require('../validations/listings');

const DAY = 86400000;
const today = (now = new Date()) => new Date(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(now));

async function hasCompletedStay(camp, user) {
  if (!user) return false;
  // Booking dates are stored at UTC midnight for the corresponding Indian calendar day.
  const [hours, minutes] = (camp.checkOutTime || '00:00').split(':').map(Number);
  const cutoff = today(Date.now() - (hours * 60 + minutes) * 60000);
  return Boolean(await Booking.exists({
    campground: camp._id, user, status: { $in: ['CONFIRMED', 'confirmed'] },
    checkOut: { $lte: cutoff },
  }));
}
const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((value, helpers) => {
  const parsed = new Date(value);
  return Number.isFinite(+parsed) && parsed.toISOString().startsWith(value) ? parsed : helpers.error('date.base');
}).required();
const request = Joi.object({
  checkIn: date, checkOut: date, guests: Joi.number().integer().positive().required(),
  expectedTotal: Joi.number().min(0),
});

function duration(start, end) {
  const nights = (end - start) / DAY;
  if (!Number.isInteger(nights) || nights < 1 || nights > 30) {
    throw new ExpressError('Choose a stay of 1 to 30 nights.', 400);
  }
  return nights;
}

async function expireHolds(scope) {
  await Booking.updateMany({ ...scope, status: 'AWAITING_PAYMENT', paymentDue: { $lte: new Date() } },
    { $set: { status: 'EXPIRED' }, $unset: { occupiedNights: 1, activeRequest: 1 } });
}

async function available(camp, { checkIn, checkOut, guests }) {
  if (!camp || camp.isActive === false || !camp.author) throw new ExpressError('Stay unavailable.', 404);
  if (checkIn < today()) throw new ExpressError('Check-in cannot be in the past.', 400);
  if (guests > camp.maxGuests) throw new ExpressError('Guest count exceeds capacity.', 400);
  await expireHolds({ campground: camp._id });
  // Includes bookings created before the nightly index existed. Checkout is exclusive.
  if (await Booking.exists({
    campground: camp._id, status: { $in: ['confirmed', 'CONFIRMED', 'AWAITING_PAYMENT'] },
    checkIn: { $lt: checkOut }, checkOut: { $gt: checkIn },
  })) throw new ExpressError('These dates are already booked.', 409);
}

async function quote(id, user, input) {
  const { checkIn, checkOut, guests, expectedTotal } = validate(request, input);
  const nights = duration(checkIn, checkOut);
  const camp = await Campground.findById(id).select('author maxGuests price isActive title images location checkInTime checkOutTime').lean();
  if (camp?.author?.equals(user)) throw new ExpressError('You cannot book your own campground.', 403);
  if (camp) camp.maxGuests ??= 10;
  await available(camp, { checkIn, checkOut, guests });
  const cents = Math.round(camp.price * 100);
  if (!Number.isFinite(camp.price) || cents < 0 || !Number.isSafeInteger(cents * nights)) {
    throw new ExpressError('This listing needs a valid nightly price.', 409);
  }
  const totalPrice = cents * nights / 100;
  if (totalPrice < 1) throw new ExpressError('Online bookings require a total of at least INR 1.', 400);
  if (expectedTotal !== undefined && expectedTotal !== totalPrice) {
    throw new ExpressError('The rate changed. Refresh to review the new total.', 409);
  }
  return { campground: camp, checkIn, checkOut, guests, nights, pricePerNight: cents / 100, totalPrice };
}

async function create(id, user, input) {
  await Booking.init();
  const details = await quote(id, user, input);
  if (await Booking.exists({ campground: id, user, checkIn: details.checkIn, checkOut: details.checkOut,
    status: { $in: ['pending', 'PENDING', 'confirmed', 'CONFIRMED'] } })) {
    throw new ExpressError('You already requested this stay.', 409);
  }
  return Booking.create({ ...details, stayTitle: details.campground.title, campground: id, user, activeRequest: true });
}

async function change(id, user, action) {
  await Booking.init();
  await expireHolds({ _id: id });
  const booking = await Booking.findById(id).lean();
  if (!booking) throw new ExpressError('Booking not found.', 404);
  const status = booking.status.toUpperCase();
  let update;
  if (action === 'cancel') {
    if (!booking.user.equals(user)) throw new ExpressError('Only the guest can cancel.', 403);
    if (!['PENDING','AWAITING_PAYMENT','CONFIRMED'].includes(status) || booking.checkIn <= today()) {
      throw new ExpressError('Only upcoming requests or confirmed stays can be cancelled.', 409);
    }
    update = { $set: { status: 'CANCELLED' }, $unset: { occupiedNights: 1, activeRequest: 1 } };
    if (booking.paidAt) update.$set.refundStatus = 'REQUESTED';
  } else {
    const camp = await Campground.findById(booking.campground);
    if (!camp?.author?.equals(user)) throw new ExpressError('Only the host can decide this request.', 403);
    if (status !== 'PENDING') throw new ExpressError('This request is no longer pending.', 409);
    if (action === 'approve') {
      const nights = duration(booking.checkIn, booking.checkOut);
      await available(camp, booking);
      const occupiedNights = Array.from({ length: nights }, (_, i) => new Date(+booking.checkIn + i * DAY));
      if (!(booking.totalPrice >= 1)) throw new ExpressError('This request needs a valid payment total.', 409);
      const endOfArrivalDay = +booking.checkIn + DAY - 330 * 60000;
      const paymentDue = new Date(Math.min(Date.now() + DAY, endOfArrivalDay));
      update = { $set: { status: 'AWAITING_PAYMENT', occupiedNights, paymentDue } };
    } else {
      update = { $set: { status: 'REJECTED' }, $unset: { activeRequest: 1 } };
    }
  }
  const result = await Booking.findOneAndUpdate({ _id: id, status: booking.status }, update, { new: true });
  if (!result) throw new ExpressError('Another action changed this booking. Refresh and retry.', 409);
  if (action === 'cancel' && result.paidAt) await require('./refunds').refundBooking(id);
  return result;
}

function present(row) {
  const nights = row.nights ?? (row.checkOut - row.checkIn) / DAY;
  return {
    ...row, status: row.status.toUpperCase(), nights,
    bookingReference: row.bookingReference || 'CW-' + String(row._id).toUpperCase(),
    pricePerNight: row.pricePerNight ?? (nights > 0 && row.totalPrice != null ? row.totalPrice / nights : null),
  };
}

module.exports = { quote, create, change, present, today, expireHolds, hasCompletedStay };
