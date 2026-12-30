const Review = require('../models/review');
const Campground = require('../models/campground');
const updateRating = require('../utils/updateRating');
const ExpressError = require('../utils/ExpressError');
const schemas = require('../validations/listings');
const { hasCompletedStay } = require('../services/bookings');

async function requireGuest(camp, author) {
  if (camp.author?.equals(author)) throw new ExpressError('Hosts cannot review their own campground.', 403);
  if (!await hasCompletedStay(camp, author)) {
    throw new ExpressError('You can review this campground after checking out of a confirmed stay here.', 403);
  }
}

async function listing(id) {
  const camp = await Campground.findOne(Campground.active({ _id: id }))
    .select('reviews author avgRating reviewCount checkOutTime');
  if (!camp) throw new ExpressError('Campground not found.', 404);
  return camp;
}

async function linkedReview(req, camp) {
  const { id, reviewId } = req.params;
  const review = await Review.findById(reviewId);
  if (!review || !camp.reviews.includes(review._id) || (review.campground && !review.campground.equals(id))) {
    throw new ExpressError('Review not found for this campground.', 404);
  }
  return review;
}

async function ownReview(req, camp) {
  const review = await linkedReview(req, camp);
  if (!review.author?.equals(req.user._id)) throw new ExpressError('Only the reviewer can change this review.', 403);
  return review;
}

async function respond(req, res, message, review, status = 200) {
  const stats = await updateRating(req.params.id);
  res.status(status).json({ success: true, message, data: { review, ...stats } });
}

module.exports.list = async (req, res) => {
  const camp = await listing(req.params.id);
  const reviews = await Review.find({ _id: { $in: camp.reviews } }).select('-enforceUnique')
    .populate('author', 'username').sort({ _id: -1 });
  res.json({ success: true, data: { reviews, avgRating: camp.avgRating, reviewCount: camp.reviewCount } });
};

module.exports.show = async (req, res) => {
  const review = await linkedReview(req, await listing(req.params.id));
  await review.populate('author', 'username');
  res.json({ success: true, data: review });
};

module.exports.createReview = async (req, res) => {
  const fields = schemas.validate(schemas.newReview, req.body?.review ?? req.body);
  const camp = await listing(req.params.id);
  const author = req.user._id;
  await requireGuest(camp, author);
  // Include older reviews that were linked only through the campground array.
  const existing = await Review.exists({ author, $or: [{ campground: camp._id }, { _id: { $in: camp.reviews } }] });
  if (existing) throw new ExpressError('You already reviewed this campground.', 409);
  const review = await Review.create({ ...fields, author, campground: camp._id, enforceUnique: true });
  const result = await Campground.updateOne(Campground.active({ _id: camp._id }), { $addToSet: { reviews: review._id } });
  if (!result.matchedCount) {
    await Review.deleteOne({ _id: review._id });
    throw new ExpressError('Campground unavailable.', 409);
  }
  return respond(req, res, 'Review added.', review, 201);
};

module.exports.editReview = async (req, res) => {
  const camp = await listing(req.params.id);
  const review = await ownReview(req, camp);
  await requireGuest(camp, req.user._id);
  review.set(schemas.validate(schemas.review, req.body?.review ?? req.body));
  await review.save();
  return respond(req, res, 'Review updated.', review);
};

module.exports.deleteReview = async (req, res) => {
  const review = await ownReview(req, await listing(req.params.id));
  await Campground.updateOne({ _id: req.params.id }, { $pull: { reviews: review._id } });
  await review.deleteOne();
  return respond(req, res, 'Review deleted.', null);
};
