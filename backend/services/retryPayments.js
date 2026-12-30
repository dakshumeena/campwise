const Booking = require('../models/booking');
const { refundBooking } = require('./refunds');

module.exports = async function retryPayments() {
  const pending = Booking.find({ refundStatus: { $in: ['REQUESTED', 'RETRY', 'PROCESSING'] } })
    .select('_id').cursor();
  for await (const row of pending) await refundBooking(row.id);
};
