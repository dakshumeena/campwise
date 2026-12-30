const router = require('express').Router();
const { requireUser } = require('../middleware/api');
const { owner, validateId } = require('../middleware/listings');
const images = require('../middleware/images');
const camps = require('../controllers/campgrounds');
const reviews = require('../controllers/reviews');

router.param('id', validateId);
router.param('reviewId', validateId);
router.get('/options', camps.options);
router.get('/', camps.index);
router.post('/', requireUser, images, camps.createCampground);
router.get('/:id', camps.showCampgrounds);
router.patch('/:id', requireUser, owner, images, camps.updateCampground);
router.delete('/:id', requireUser, owner, camps.deleteCampground);
router.get('/:id/reviews', reviews.list);
router.get('/:id/reviews/:reviewId', reviews.show);
router.post('/:id/reviews', requireUser, reviews.createReview);
router.patch('/:id/reviews/:reviewId', requireUser, reviews.editReview);
router.delete('/:id/reviews/:reviewId', requireUser, reviews.deleteReview);

module.exports = router;
