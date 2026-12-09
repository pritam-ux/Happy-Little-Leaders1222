const router = require('express').Router();
const { recordActivity } = require('../lib/activity');
const mongoose = require('mongoose');
const Announcement = require('../models/Announcement');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');

router.get('/', requireAuth, wrap(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? {}
      // trusted(): this operator is written by us, not taken from the request
      : { audience: mongoose.trusted({ $in: ['all', req.user.role === 'parent' ? 'parents' : 'teachers'] }) };
  const items = await Announcement.find(filter).sort({ createdAt: -1 }).limit(50);
  res.json(items);
}));

router.post('/', requireAuth, requireRole('teacher', 'admin'), validate(schemas.announcement), wrap(async (req, res) => {
  const item = await Announcement.create({ ...req.valid.body, postedBy: req.user._id });
  await recordActivity(req.user, 'announcement', { detail: item.title });
  res.status(201).json(item);
}));

router.delete('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), wrap(async (req, res) => {
  await Announcement.findByIdAndDelete(req.valid.params.id);
  res.json({ ok: true });
}));

module.exports = router;
