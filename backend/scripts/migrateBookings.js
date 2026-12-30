const { MongoClient } = require('mongoose').mongo;
const DAY = 86400000;

// Native collection access avoids Mongoose defaults and index creation during a dry run.
async function migrate(collection, apply = false) {
  const report = { scanned: 0, changes: 0, applied: 0, skipped: [] };
  for await (const row of collection.find({})) {
    report.scanned++;
    const nights = (row.checkOut - row.checkIn) / DAY;
    const status = String(row.status).toUpperCase();
    if (!['PENDING','AWAITING_PAYMENT','EXPIRED','CONFIRMED','REJECTED','CANCELLED'].includes(status) ||
        !(row.checkIn instanceof Date && row.checkOut instanceof Date) ||
        !Number.isInteger(nights) || nights < 1 || !Number.isFinite(row.totalPrice) || row.totalPrice < 0) {
      report.skipped.push(String(row._id));
      continue;
    }
    const fields = {};
    if (!row.bookingReference) fields.bookingReference = 'CW-' + String(row._id).toUpperCase();
    if (row.nights == null) fields.nights = nights;
    if (row.pricePerNight == null) fields.pricePerNight = row.totalPrice / nights;
    if (row.status !== status) fields.status = status;
    if (!Object.keys(fields).length) continue;
    report.changes++;
    if (apply) {
      const result = await collection.updateOne({
        _id: row._id, status: row.status, totalPrice: row.totalPrice,
        checkIn: row.checkIn, checkOut: row.checkOut, updatedAt: row.updatedAt ?? null,
      }, { $set: fields });
      report.applied += result.modifiedCount;
    }
  }
  return report;
}

if (require.main === module) {
  require('../config/env');
  const client = new MongoClient(process.env.MONGO_URI);
  const apply = process.argv.includes('--apply');
  migrate(client.db().collection('bookings'), apply)
    .then(report => console.log(apply ? 'Applied' : 'Dry run', report))
    .catch(() => { console.error('Migration failed. Check database access and unique references.'); process.exitCode = 1; })
    .finally(() => client.close());
}

module.exports = migrate;
