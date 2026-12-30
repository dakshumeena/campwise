const maptiler = require('@maptiler/client');
const Campground = require('../models/campground');
const Booking = require('../models/booking');
const media = require('../cloudinary');
const ExpressError = require('../utils/ExpressError');
const sanitize = require('../utils/sanitizeText');
maptiler.config.apiKey = process.env.MAPTILER_API_KEY;

async function geocode(location) {
  let result;
  try {
    result = await maptiler.geocoding.forward(location, { limit: 1 });
  } catch {
    throw new ExpressError('Location lookup unavailable. Please retry.', 502);
  }
  const place = result.features?.[0];
  if (!place) throw new ExpressError('Location not found. Include the city and state.', 400);
  return { geometry: place.geometry, location: sanitize(place.place_name || location) };
}

async function save(camp, values, files = []) {
  const { deleteImages = [], ...fields } = values;
  const removed = camp.images.filter(image => deleteImages.includes(image.filename));
  if (removed.length !== deleteImages.length) {
    throw new ExpressError('Select only images from this campground.', 400);
  }
  const retained = camp.images.filter(image => !deleteImages.includes(image.filename));
  if (files.length && retained.length + files.length > 8) {
    throw new ExpressError('A campground can have up to 8 images.', 400);
  }
  if (fields.location && camp.location !== fields.location) {
    Object.assign(fields, await geocode(fields.location));
  }
  const uploaded = [];
  try {
    for (const file of files) uploaded.push(await media.uploadImage(file));
    if (files.length || removed.length) fields.images = [...retained, ...uploaded];
    if (camp.isNew) {
      camp.set(fields);
      await camp.save();
    } else {
      // Compare the previous images when replacing the array to avoid losing a concurrent upload.
      const filter = Campground.active({ _id: camp._id, author: camp.author });
      if (fields.images) {
        // Older documents may not have an images field.
        if (camp.images.length) filter.images = camp.images;
        else filter['images.0'] = { $exists: false };
      }
      camp = await Campground.findOneAndUpdate(filter, { $set: fields }, { new: true, runValidators: true });
      if (!camp) throw new ExpressError('Listing changed. Reload and retry.', 409);
    }
  } catch (error) {
    await media.removeImages(uploaded);
    throw error;
  }
  await media.removeImages(removed);
  return camp;
}

async function details(id) {
  const campground = await Campground.findOne(Campground.active({ _id: id }))
    .populate({ path: 'reviews', populate: { path: 'author', select: 'username' } })
    .populate('author', 'username');
  if (!campground) throw new ExpressError('Campground not found.', 404);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  await require('./bookings').expireHolds({ campground: id });
  const bookedRanges = await Booking.find({
    campground: id, status: { $in: ['confirmed', 'CONFIRMED', 'AWAITING_PAYMENT'] }, checkOut: { $gt: today },
  }).select('checkIn checkOut -_id').sort({ checkIn: 1 });
  return { campground, bookedRanges };
}

module.exports = { save, details };
