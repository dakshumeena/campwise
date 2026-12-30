const Campground = require('../models/campground');

module.exports = async function home(req, res) {
  const [data] = await Campground.aggregate([
    { $match: Campground.active() },
    { $project: {
      title: 1, images: 1, location: 1, city: 1, state: 1, category: 1,
      price: 1, avgRating: 1, reviewCount: 1, createdAt: 1,
    } },
    { $facet: {
      featured: [
        { $match: { 'images.0.url': { $exists: true } } },
        { $sort: { reviewCount: -1, avgRating: -1, _id: -1 } }, { $limit: 4 },
      ],
      top: [
        { $match: { reviewCount: { $gt: 0 } } },
        { $sort: { avgRating: -1, reviewCount: -1, _id: -1 } }, { $limit: 4 },
      ],
      recent: [{ $sort: { _id: -1 } }, { $limit: 4 }],
      destinations: [
        { $match: { location: { $type: 'string' } } },
        { $sort: { 'images.0.url': -1 } },
        { $group: {
          _id: { $trim: { input: { $ifNull: ['$city', { $first: { $split: ['$location', ','] } }] } } },
          state: { $first: '$state' }, count: { $sum: 1 }, image: { $first: { $first: '$images.url' } },
        } },
        { $match: { _id: { $ne: '' } } },
        { $sort: { count: -1, _id: 1 } }, { $limit: 24 },
      ],
    } },
  ]);
  res.json({ success: true, data });
};
