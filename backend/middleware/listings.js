const Campground = require('../models/campground');
const ExpressError = require('../utils/ExpressError');
const { isObjectIdOrHexString } = require('mongoose');

function validateId(req, res, next, id) {
  if (!isObjectIdOrHexString(id)) throw new ExpressError('Invalid ID.', 400);
  next();
}

async function owner(req, res, next) {
  const camp = await Campground.findOne(Campground.active({ _id: req.params.id }));
  if (!camp) throw new ExpressError('Campground not found.', 404);
  if (!camp.author?.equals(req.user._id)) throw new ExpressError('Only the host can manage this listing.', 403);
  req.campground = camp;
  next();
}

module.exports = { validateId, owner };
