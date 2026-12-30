require('../config/env');
const cloudinary = require('cloudinary').v2;
const ExpressError = require('../utils/ExpressError');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET,
});

function uploadImage(file) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      folder: 'Campwise', resource_type: 'image', allowed_formats: ['jpg', 'png', 'jpeg'],
    }, (error, result) => {
      if (error) return reject(new ExpressError('Image upload failed. Please retry.', 502));
      resolve({ url: result.secure_url, filename: result.public_id });
    });
    stream.end(file.buffer);
  });
}

async function removeImages(images) {
  // Seed photos and external URLs do not belong to this Cloudinary folder.
  const owned = images.filter(image => image.filename?.startsWith('Campwise/'));
  const results = await Promise.allSettled(owned.map(image => cloudinary.uploader.destroy(image.filename)));
  results.forEach((result, index) => {
    if (result.status === 'rejected') console.warn('Image cleanup failed:', owned[index].filename);
  });
}

module.exports = { cloudinary, uploadImage, removeImages };
