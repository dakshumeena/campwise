const mongoose = require('mongoose');
const Campground = require('../models/campground');

module.exports = async function updateRating(campgroundId) {
  const [stats] = await Campground.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(campgroundId) } },
    { $lookup: { from: 'reviews', localField: 'reviews', foreignField: '_id', as: 'reviewDocs' } },
    { $project: { avg: { $avg: '$reviewDocs.rating' }, count: { $size: '$reviewDocs' } } }
  ]);
  const values = {
    avgRating: stats?.avg ? Math.round(stats.avg * 10) / 10 : 0,
    reviewCount: stats?.count || 0
  };
  await Campground.updateOne({ _id: campgroundId }, values);
  return values;
};