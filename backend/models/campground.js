const mongoose = require('mongoose');
const categories = require('../utils/categories');
const amenities = require('../utils/amenities');
const { Schema } = mongoose;

const campgroundSchema = new Schema({
  title: String,
  images: [{ url: String, filename: String }],
  price: { type: Number, min: 0 },
  city: String,
  state: String,
  category: { type: String, enum: categories },
  maxGuests: { type: Number, min: 1, validate: Number.isInteger, default: 10 },
  checkInTime: String,
  checkOutTime: String,
  isActive: { type: Boolean, default: true },
  description: String,
  location: String,
  amenities: [{ type: String, enum: amenities }],
  avgRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  geometry: {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: { type: [Number], required: true },
  },
  author: { type: Schema.Types.ObjectId, ref: 'User' },
  reviews: [{ type: Schema.Types.ObjectId, ref: 'Review' }],
}, { timestamps: true });

campgroundSchema.index({ geometry: '2dsphere' });
campgroundSchema.index({ author: 1, isActive: 1 });
campgroundSchema.index({ price: 1, _id: 1 });
campgroundSchema.index({ avgRating: -1, reviewCount: -1, _id: 1 });
campgroundSchema.statics.active = function (filter = {}) {
  return { ...filter, isActive: { $ne: false } };
};

module.exports = mongoose.model('Campground', campgroundSchema);
