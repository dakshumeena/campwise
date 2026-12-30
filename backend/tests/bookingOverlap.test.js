const bookingOverlaps = require('../utils/bookingOverlap');

describe('booking overlap', () => {
  test('rejects overlapping dates', () => {
    expect(bookingOverlaps(
      '2026-12-01',
      '2026-12-05',
      '2026-12-03',
      '2026-12-07'
    )).toBe(true);
  });

  test('allows back-to-back dates', () => {
    expect(bookingOverlaps(
      '2026-12-05',
      '2026-12-08',
      '2026-12-01',
      '2026-12-05'
    )).toBe(false);
  });

  test('rejects a booking fully inside an existing booking', () => {
    expect(bookingOverlaps(
      '2026-12-02',
      '2026-12-03',
      '2026-12-01',
      '2026-12-05'
    )).toBe(true);
  });
});
