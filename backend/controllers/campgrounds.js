const Campground = require('../models/campground');
const User = require('../models/user');
const search = require('../services/search');
const listings = require('../services/listings');
const { hasCompletedStay } = require('../services/bookings');
const schemas = require('../validations/listings');
const ExpressError = require('../utils/ExpressError');

module.exports.options = (req, res) => {
  res.json({ success: true, data: {
    categories: require('../utils/categories'), amenities: require('../utils/amenities'),
  } });
};

module.exports.index = async (req, res) => {
  const query = { ...req.query };
  // Axios serializes arrays using brackets, while HTML checkboxes repeat the key.
  if (query['amenities[]'] && !query.amenities) {
    query.amenities = query['amenities[]'];
    delete query['amenities[]'];
  }
  const filters = schemas.validate(schemas.search, query);
  const result = await search(filters);
  res.json({ success: true, data: result });
};

module.exports.showCampgrounds = async (req, res) => {
  const data = await listings.details(req.params.id);
  data.hasCompletedStay = await hasCompletedStay(data.campground, req.user?._id);
  res.json({ success: true, data });
};

module.exports.createCampground = async (req, res) => {
  const input = req.body?.campground ?? req.body;
  if (input?.amenities === '') input.amenities = [];
  const fields = schemas.validate(schemas.create, input);
  const camp = await listings.save(new Campground({ author: req.user._id }), fields, req.files);
  res.status(201).json({ success: true, message: 'Campground created.', data: camp });
};

module.exports.updateCampground = async (req, res) => {
  let input = req.body?.campground ?? req.body ?? {};
  if (req.body?.campground && req.body.deleteImages) input = { ...input, deleteImages: req.body.deleteImages };
  if (input.amenities === '') input.amenities = [];
  const fields = schemas.validate(schemas.edit, input);
  if (!Object.keys(fields).length && !req.files?.length) throw new ExpressError('No changes supplied.', 400);
  const camp = await listings.save(req.campground, fields, req.files);
  res.json({ success: true, message: 'Campground updated.', data: camp });
};

module.exports.deleteCampground = async (req, res) => {
  const id = req.campground._id;
  await Campground.updateOne({ _id: id, author: req.user._id }, { $set: { isActive: false } });
  await User.updateMany({ favorites: id }, { $pull: { favorites: id } });
  res.json({ success: true, message: 'Campground archived.', data: { id } });
};
