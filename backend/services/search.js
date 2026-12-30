const Campground = require('../models/campground');
const ExpressError = require('../utils/ExpressError');

module.exports = async function search(filters) {
  const { q, minPrice, maxPrice, minRating, category, guests, amenities,
    lat, lng, radius, sort, page } = filters;
  if (minPrice > maxPrice) throw new ExpressError('Minimum price exceeds maximum price.', 400);
  const limit = 12;
  const match = Campground.active();
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    match.$or = [
      { title: { $regex: safe, $options: 'i' } },
      { city: { $regex: safe, $options: 'i' } },
      { state: { $regex: safe, $options: 'i' } },
      { location: { $regex: safe, $options: 'i' } }
    ];
  }
  if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
    match.price = {};
    if (Number.isFinite(minPrice)) match.price.$gte = minPrice;
    if (Number.isFinite(maxPrice)) match.price.$lte = maxPrice;
  }
  if (amenities.length) match.amenities = { $all: amenities };

  if (category) match.category = category;
  if (minRating) match.avgRating = { $gte: minRating };
  // Prior to per-property capacity, the legacy form allowed up to ten guests.
  if (guests) match.$expr = { $gte: [{ $ifNull: ['$maxGuests', 10] }, guests] };

  const hasGeo = Number.isFinite(lat) && Number.isFinite(lng);
  const pipeline = hasGeo
    ? [{ $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distance',
        maxDistance: radius * 1000,
        spherical: true,
        query: match
      } }]
    : [{ $match: match }];

  const sortMap = {
    newest: { _id: -1 },
    priceAsc: { price: 1, _id: 1 },
    priceDesc: { price: -1, _id: 1 },
    rating: { avgRating: -1, reviewCount: -1, _id: 1 },
    nearest: { distance: 1, _id: 1 }
  };
  pipeline.push({ $sort: sortMap[sort === 'nearest' && !hasGeo ? 'newest' : sort] || sortMap.newest });
  pipeline.push({ $project: {
    title: 1, location: 1, city: 1, state: 1, price: 1, description: 1, images: 1,
    category: 1, amenities: 1, maxGuests: 1, author: 1, avgRating: 1, reviewCount: 1,
    geometry: 1, distance: 1, createdAt: 1, updatedAt: 1, checkInTime: 1, checkOutTime: 1,
  } });
  pipeline.push({ $facet: {
    data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
    total: [{ $count: 'count' }]
  } });

  const [result] = await Campground.aggregate(pipeline);
  const total = result.total[0]?.count || 0;
  const totalPages = Math.max(Math.ceil(total / limit), 1);

  const campgrounds = result.data.map(({ distance, ...camp }) => ({
    maxGuests: 10, avgRating: 0, reviewCount: 0, images: [], amenities: [], ...camp,
    distanceKm: distance == null ? null : Number((distance / 1000).toFixed(1)),
  }));
  return { campgrounds, total, page, totalPages, limit };
};
