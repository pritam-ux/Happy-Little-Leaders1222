const router = require('express').Router();
const Visit = require('../models/Visit');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');
const limits = require('../lib/limits');

// Public form. Rate limited, validated, and with a hidden "website" field
// that only bots fill in: those get a normal-looking reply and nothing is saved.
router.post('/', limits.forms, validate(schemas.visit), wrap(async (req, res) => {
  const { website, ...fields } = req.valid.body;
  if (website) return res.status(201).json({ ok: true });
  const item = await Visit.create(fields);
  res.status(201).json({ ok: true, id: item._id });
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
