const mongoose = require('mongoose');
const { randomUUID } = require('node:crypto');
const { Schema } = mongoose;
const statuses = ['PENDING', 'AWAITING_PAYMENT', 'EXPIRED', 'CONFIRMED', 'REJECTED', 'CANCELLED'];

const bookingSchema = new Schema({
  bookingReference: { type: String, default: () => 'CW-' + randomUUID().toUpperCase() },
  campground: { type: Schema.Types.ObjectId, ref: 'Campground', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
  guests: { type: Number, min: 1, default: 1, validate: Number.isInteger },
  nights: { type: Number, min: 1, validate: Number.isInteger },
  pricePerNight: { type: Number, min: 0 },
  totalPrice: { type: Number, min: 0 },
  status: { type: String, enum: [...statuses, ...statuses.map(s => s.toLowerCase())], default: 'PENDING' },
  paymentDue: Date,
  razorpayOrderId: { type: String, unique: true, sparse: true, select: false },
  razorpayPaymentId: { type: String, unique: true, sparse: true, select: false },
  paidAt: Date,
  refundStatus: { type: String, enum: ['REQUESTED', 'PROCESSING', 'RETRY', 'FAILED', 'REFUNDED'] },
  refundId: String,
  refundedAt: Date,
  stayTitle: String,
  activeRequest: { type: Boolean, select: false },
  occupiedNights: { type: [Date], default: undefined, select: false },
}, { timestamps: true });

bookingSchema.index({ status: 1, paymentDue: 1 });
bookingSchema.index({ refundStatus: 1 }, { sparse: true });
bookingSchema.index({ bookingReference: 1 }, { unique: true, sparse: true });
bookingSchema.index({ campground: 1, checkIn: 1, checkOut: 1 });
bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ campground: 1, user: 1, checkIn: 1, checkOut: 1 }, {
  unique: true, partialFilterExpression: { activeRequest: true },
});
// A unique multikey index claims each night in the same write that reserves a stay for payment.
bookingSchema.index({ campground: 1, occupiedNights: 1 }, {
  unique: true, partialFilterExpression: { occupiedNights: { $exists: true } },
});

module.exports = mongoose.model('Booking', bookingSchema);
