

module.exports = function invoice(row, output) {
  const PDFDocument = require('pdfkit');
  const pdf = new PDFDocument({ size: 'A4', margin: 48, info: { Title: 'CampWise test invoice' } });
  pdf.pipe(output);
  const green = '#104D3A';
  const muted = '#546962';
  const date = value => new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  });
  const money = value => 'INR ' + value.toFixed(2);
  const line = (text, y, size = 12, bold = false, x = 48, color = green) =>
    pdf.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(size).fillColor(color)
      .text(text, x, y, { width: 547 - x, height: size * 1.4, ellipsis: true });
  pdf.rect(0, 0, 596, 122).fill(green);
  line('CampWise', 40, 26, true, 48, 'white');
  line('TEST INVOICE', 48, 14, true, 426, 'white');
  line('INV-' + row.id.toUpperCase(), 84, 11, false, 48, 'white');
  line('Booking reference', 160, 11, false, 48, muted);
  line(row.bookingReference, 180, 12, true);
  line('Payment date', 160, 11, false, 420, muted);
  line(date(row.paidAt), 180, 12, true, 420);
  line(row.stayTitle || row.campground?.title || 'Campground stay', 242, 20, true);
  line(date(row.checkIn) + ' - ' + date(row.checkOut) + '   /   Guests ' + row.guests, 278);
  line('Billed to ' + (row.user?.email || 'Guest'), 307);
  pdf.rect(48, 364, 499, 45).fill('#EDF5F0');
  for (const [x, label, value] of [[60, 'Nights', String(row.nights)], [202, 'Nightly rate', money(row.pricePerNight)],
    [390, 'Amount paid', money(row.totalPrice)]]) {
    line(label, 380, 11, true, x);
    line(value, 429, 13, true, x);
  }
  pdf.moveTo(48, 467).lineTo(547, 467).strokeColor('#BCCEC5').stroke();
  line('Payment ID     ' + row.razorpayPaymentId, 493);
  line('Order ID          ' + row.razorpayOrderId, 519);
  if (row.refundStatus) line('Refund            ' + row.refundStatus + '   ' + (row.refundId || ''), 545);
  line('Net paid', 612, 15, true);
  line(money(row.refundStatus === 'REFUNDED' ? 0 : row.totalPrice), 612, 15, true, 390);
  line('Razorpay test mode. No funds were transferred.', 725, 11, false, 48, muted);
  line('For demonstration only. This document has no tax or settlement value.', 744, 10, false, 48, muted);
  pdf.end();
};
