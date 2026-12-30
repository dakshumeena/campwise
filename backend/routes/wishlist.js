const router = require('express').Router();
const { requireUser } = require('../middleware/api');
const { validateId } = require('../middleware/listings');
const User = require('../models/user');
const Campground = require('../models/campground');
const ExpressError = require('../utils/ExpressError');

router.use(requireUser);
router.param('id', validateId);
router.get('/', async (req, res) => {
  const stays = await Campground.find(Campground.active({ _id: { $in: req.user.favorites } }))
    .select('title images price category city state location reviewCount avgRating').lean();
  const byId = new Map(stays.map(stay => [String(stay._id), stay]));
  const ids = [...new Set(req.user.favorites.map(String))].reverse();
  res.json({ success: true, data: ids.map(id => byId.get(id)).filter(Boolean) });
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  if (!await Campground.exists(Campground.active({ _id: id }))) {
    throw new ExpressError('Campground not found.', 404);
  }
  await User.updateOne({ _id: req.user._id }, { $addToSet: { favorites: id } });
  res.json({ success: true, data: { id, saved: true } });
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  await User.updateOne({ _id: req.user._id }, { $pull: { favorites: id } });
  res.json({ success: true, data: { id, saved: false } });
});

module.exports = router;
