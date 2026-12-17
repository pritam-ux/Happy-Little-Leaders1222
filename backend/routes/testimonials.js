const router = require('express').Router();
const Testimonial = require('../models/Testimonial');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');
const { googleReviews } = require('../lib/googleReviews');

// Public: approved reviews only, with nothing that identifies the account
router.get('/', wrap(async (_req, res) => {
  const items = await Testimonial.find({ status: 'approved' }).sort({ updatedAt: -1 }).limit(30);
  res.json(items.map((t) => ({ id: t._id, name: t.displayName, text: t.text, rating: t.rating })));
}));

// Public: the school's Google rating and latest Google reviews (cached on the server)
router.get('/google', wrap(async (_req, res) => {
  const data = await googleReviews();
  res.set('Cache-Control', 'public, max-age=900');
  res.json(data);
}));

// Admin: everything, for approving
router.get('/all', requireAuth, requireRole('admin'), wrap(async (_req, res) => {
  const items = await Testimonial.find().sort({ createdAt: -1 }).limit(500);
  res.json(items);
}));

// A parent's own review, if they have written one
router.get('/mine', requireAuth, requireRole('parent'), wrap(async (req, res) => {
  res.json(await Testimonial.findOne({ parent: req.user._id }));
}));

// One review per family. Writing again replaces it and sends it back for approval.
router.put('/mine', requireAuth, requireRole('parent'), validate(schemas.testimonial), wrap(async (req, res) => {
  const item = await Testimonial.findOneAndUpdate(
    { parent: req.user._id },
    { ...req.valid.body, status: 'pending' },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );
  res.json(item);
}));

router.patch('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), validate(schemas.testimonialStatus), wrap(async (req, res) => {
  const item = await Testimonial.findByIdAndUpdate(req.valid.params.id, { status: req.valid.body.status }, { new: true });
  if (!item) return res.status(404).json({ message: 'Review not found' });
  return res.json(item);
}));

router.delete('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), wrap(async (req, res) => {
  await Testimonial.findByIdAndDelete(req.valid.params.id);
  res.json({ ok: true });
}));

module.exports = router;
