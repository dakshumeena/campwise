module.exports = function bookingOverlaps(checkIn, checkOut, existingCheckIn, existingCheckOut) {
  return new Date(existingCheckIn) < new Date(checkOut)
    && new Date(existingCheckOut) > new Date(checkIn);
};
