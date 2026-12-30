const multer = require('multer');
const ExpressError = require('../utils/ExpressError');

const parse = multer({
  storage: multer.memoryStorage(),
  limits: { files: 8, fileSize: 5 * 1024 * 1024, fields: 60, fieldSize: 40000 },
}).array('image', 8);

const signatures = new Map([
  ['image/jpeg', Buffer.from('ffd8ff', 'hex')],
  ['image/png', Buffer.from('89504e470d0a1a0a', 'hex')],
]);

module.exports = function images(req, res, next) {
  parse(req, res, error => {
    if (error) {
      if (error.code === 'LIMIT_FILE_SIZE') return next(new ExpressError('Maximum image size is 5 MB.', 413));
      return next(new ExpressError('Invalid upload. Send up to 8 images in the image field.', 400));
    }
    for (const file of req.files || []) {
      const signature = signatures.get(file.mimetype);
      if (!signature || !file.buffer.subarray(0, signature.length).equals(signature)) {
        return next(new ExpressError('Upload JPEG or PNG images only.', 400));
      }
    }
    next();
  });
};
