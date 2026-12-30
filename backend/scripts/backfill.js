const { MongoClient } = require('mongoose').mongo;

// Use native collections so previewing older data cannot create indexes or apply defaults.
async function migrateReviews(db, apply = false) {
  const camps = db.collection('campgrounds');
  const reviews = db.collection('reviews');
  const report = { links: 0, ratings: 0, applied: 0, skipped: [] };
  const cursor = camps.aggregate([
    { $project: { reviews: 1, avgRating: 1, reviewCount: 1 } },
    { $lookup: { from: 'reviews', localField: 'reviews', foreignField: '_id',
      pipeline: [{ $project: { campground: 1, rating: 1 } }], as: 'docs' } },
    { $set: { average: { $avg: '$docs.rating' } } },
  ]);

  for await (const camp of cursor) {
    const ids = camp.reviews ?? [];
    const missing = [];
    let conflict = !Array.isArray(ids) || ids.length !== camp.docs.length;
    for (const review of camp.docs) {
      if (review.campground != null) {
        if (!camp._id.equals(review.campground)) conflict = true;
      } else if (await camps.findOne({ _id: { $ne: camp._id }, reviews: review._id }, { projection: { _id: 1 } })) {
        conflict = true;
      } else {
        missing.push(review._id);
      }
    }
    // A dangling or shared reference needs a human decision before changing this listing.
    if (conflict) {
      report.skipped.push(String(camp._id));
      continue;
    }
    report.links += missing.length;
    if (apply && missing.length) {
      const result = await reviews.updateMany({ _id: { $in: missing }, campground: null },
        { $set: { campground: camp._id } });
      report.applied += result.modifiedCount;
    }
    const avgRating = Math.round((camp.average ?? 0) * 10) / 10;
    const reviewCount = camp.docs.length;
    if (camp.avgRating === avgRating && camp.reviewCount === reviewCount) continue;
    report.ratings++;
    if (apply) {
      const result = await camps.updateOne({ _id: camp._id, reviews: camp.reviews ?? null },
        { $set: { avgRating, reviewCount } });
      report.applied += result.modifiedCount;
    }
  }
  return report;
}

if (require.main === module) {
  require('../config/env');
  const client = new MongoClient(process.env.MONGO_URI);
  const apply = process.argv.includes('--apply');
  migrateReviews(client.db(), apply)
    .then(report => console.log(apply ? 'Applied' : 'Dry run', report))
    .catch(() => { console.error('Review migration failed. Check database access and review links.'); process.exitCode = 1; })
    .finally(() => client.close());
}

module.exports = migrateReviews;
