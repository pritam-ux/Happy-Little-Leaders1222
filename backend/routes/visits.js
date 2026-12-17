const router = require('express').Router();
const mongoose = require('mongoose');
const Visit = require('../models/Visit');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');
const limits = require('../lib/limits');

// Public form. Rate limited, validated, and with a hidden "website" field
// that only bots fill in: those get a normal-looking reply and nothing is saved.
router.post('/', limits.forms, validate(schemas.visit), wrap(async (req, res) => {
  const { website, ...fields } = req.valid.body;
  if (website) return res.status(201).json({ ok: true });
  try {
    const item = await Visit.create(fields);
    res.status(201).json({ ok: true, id: item._id });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Sorry, someone has just booked that slot. Please pick another time.', slotTaken: true });
    }
    throw err;
  }
}));

// Public: which slots are already booked, from today on, so every visitor sees
// the same taken slots. Only campus, date and time: no names or phone numbers.
router.get('/slots', validate(schemas.visitSlotsQuery, 'query'), wrap(async (req, res) => {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  // trusted(): these operators are written by us, not taken from the request
  const filter = { slotTime: mongoose.trusted({ $type: 'string' }), preferredDate: mongoose.trusted({ $gte: today }) };
  if (req.valid.query.branch) filter.branch = req.valid.query.branch;
  const items = await Visit.find(filter).select('branch preferredDate slotTime -_id').limit(2000).lean();
  res.json(items.map((v) => ({ campus: v.branch, date: v.preferredDate, time: v.slotTime })));
}));

router.get('/', requireAuth, requireRole('admin'), wrap(async (_req, res) => {
  const items = await Visit.find().sort({ createdAt: -1 }).limit(200);
  res.json(items);
}));

router.delete('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), wrap(async (req, res) => {
  await Visit.findByIdAndDelete(req.valid.params.id);
  res.json({ ok: true });
}));

module.exports = router;
