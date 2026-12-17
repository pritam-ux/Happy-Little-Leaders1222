const router = require('express').Router();
const mongoose = require('mongoose');
const Diary = require('../models/Diary');
const Photo = require('../models/Photo');
const { recordActivity } = require('../lib/activity');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');

const dayKey = (d) => d.toISOString().slice(0, 10);

/**
 * The classroom diary. Families read their own child's class, teachers read
 * and write their own class, admins see every class (?classroom= to narrow).
 * Newest day first, ?days= back (default 30).
 */
router.get('/', requireAuth, validate(schemas.diaryQuery, 'query'), wrap(async (req, res) => {
  const { days, classroom } = req.valid.query;
  const since = dayKey(new Date(Date.now() - days * 24 * 60 * 60 * 1000));
  const filter = { date: mongoose.trusted({ $gte: since }) };
  if (req.user.role === 'admin') {
    if (classroom) filter.classroom = classroom;
  } else {
    // Families and teachers only ever see their own classroom, whatever the query says
    if (!req.user.classroom) return res.json([]);
    filter.classroom = req.user.classroom;
  }
  const entries = await Diary.find(filter).sort({ date: -1, classroom: 1 }).limit(500).lean();
  res.json(entries.map((e) => ({ ...e, photos: (e.photos || []).map((id) => ({ id, src: `/photos/${id}/image` })) })));
}));

/** Write (or rewrite) a classroom's day. Teachers write for their own class. */
router.put('/', requireAuth, requireRole('teacher', 'admin'), validate(schemas.diary), wrap(async (req, res) => {
  const { date, sections, photos } = req.valid.body;
  const classroom = req.user.role === 'teacher' ? req.user.classroom : req.valid.body.classroom;
  if (!classroom) {
    return res.status(400).json({
      message: req.user.role === 'teacher' ? 'Your account has no classroom yet. Ask the office to set one.' : 'Choose a classroom',
      field: 'classroom',
    });
  }
  const filled = Object.fromEntries(Object.entries(sections).filter(([, v]) => v));
  if (!Object.keys(filled).length && !photos.length) {
    return res.status(400).json({ message: 'Write at least one section or add a photo' });
  }
  // Only photos uploaded for this same classroom can be attached
  const owned = photos.length
    ? await Photo.find({ _id: mongoose.trusted({ $in: photos }), kind: 'diary', classroom }).select('_id')
    : [];
  if (owned.length !== photos.length) return res.status(400).json({ message: 'One of the photos could not be found for this class' });

  const isNew = !(await Diary.exists({ classroom, date }));
  const entry = await Diary.findOneAndUpdate(
    { classroom, date },
    { sections: filled, photos, author: req.user._id, authorName: req.user.name },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );
  await recordActivity(req.user, 'diary', { classroom, detail: `${isNew ? 'Wrote' : 'Updated'} the diary for ${date}` });
  res.status(isNew ? 201 : 200).json(entry);
}));

router.delete('/:id', requireAuth, requireRole('teacher', 'admin'), validate(schemas.id, 'params'), wrap(async (req, res) => {
  const filter = { _id: req.valid.params.id };
  if (req.user.role === 'teacher') filter.classroom = req.user.classroom || '__none__';
  const entry = await Diary.findOneAndDelete(filter);
  if (entry?.photos?.length) await Photo.deleteMany({ _id: mongoose.trusted({ $in: entry.photos }), kind: 'diary' });
  res.json({ ok: true });
}));

module.exports = router;
