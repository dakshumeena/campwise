const Joi = require('joi');
const categories = require('../utils/categories');
const amenities = require('../utils/amenities');
const sanitize = require('../utils/sanitizeText');
const ExpressError = require('../utils/ExpressError');

const text = max => Joi.string().trim().max(max).custom((value, helpers) =>
  sanitize(value) || helpers.error('string.empty'));
const amenityList = Joi.array().items(Joi.string().valid(...amenities)).single().unique();
const time = Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/);
const price = Joi.number().min(0).precision(2);
const guests = Joi.number().integer().positive();
const fields = Joi.object({
  title: text(150), location: text(250), city: text(100), state: text(100),
  category: Joi.string().valid(...categories), maxGuests: guests,
  description: text(10000), price: price.min(1), amenities: amenityList,
  checkInTime: time, checkOutTime: time,
});
const create = fields.fork(['title', 'price', 'location', 'description', 'category', 'maxGuests'],
  field => field.required());
const edit = fields.keys({
  deleteImages: Joi.array().items(Joi.string().max(255)).single().unique(),
});
const review = Joi.object({ rating: Joi.number().integer().min(1).max(5), body: text(3000) }).min(1);
const search = Joi.object({
  q: Joi.string().trim().max(150).allow('').default(''),
  minPrice: price.empty(''), maxPrice: price.empty(''),
  minRating: Joi.number().min(0).max(5),
  category: Joi.string().valid(...categories), guests,
  amenities: amenityList.default([]),
  page: Joi.number().integer().min(1).max(1000000).default(1),
  sort: Joi.string().valid('newest', 'priceAsc', 'priceDesc', 'rating', 'nearest').default('newest'),
  lat: Joi.number().min(-90).max(90).empty(''),
  lng: Joi.number().min(-180).max(180).empty(''),
  radius: Joi.number().positive().max(20000).default(50),
}).and('lat', 'lng');

function validate(schema, input) {
  const { value, error } = schema.required().validate(input);
  if (error) throw new ExpressError(error.details[0].message, 400);
  return value;
}

module.exports = {
  validate, create, edit, search, review,
  newReview: review.fork(['body', 'rating'], field => field.required()),
};
