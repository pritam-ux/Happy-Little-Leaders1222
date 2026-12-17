const express = require('express');
const mongoose = require('mongoose');
const Photo = require('../models/Photo');
const Diary = require('../models/Diary');
const { loadUser, requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');
const limits = require('../lib/limits');

const router = express.Router();
const MAX_BYTES = 3 * 1024 * 1024;

// What the file really is, read from its first bytes. The Content-Type the
// browser sends is not trusted.
function sniff(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** Whether this signed-in user may see a class (diary) photo. */
function canSeeClass(user, classroom) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return Boolean(classroom && user.classroom === classroom);
}

// Public: the photos uploaded to the gallery (the site's own photos are in the page itself)
router.get('/', wrap(async (_req, res) => {
  const items = await Photo.find({ kind: 'gallery' }).sort({ createdAt: -1 }).limit(500);
  res.json(items.map((p) => p.toPublicJSON()));
}));

// The image. Gallery photos are public; diary photos need a session in that classroom.
router.get('/:id/image', validate(schemas.id, 'params'), wrap(async (req, res) => {
  const photo = await Photo.findById(req.valid.params.id).select('+data');
  if (!photo) return res.status(404).json({ message: 'Photo not found' });

  if (photo.kind === 'diary') {
    // Checked here rather than as middleware, so a public gallery image never needs a session
    const user = await loadUser(req);
    if (!user) return res.status(401).json({ message: 'Please log in' });
    if (!canSeeClass(user, photo.classroom)) return res.status(403).json({ message: 'You do not have access to this' });
    res.set('Cache-Control', 'private, max-age=3600');
  } else {
    res.set('Cache-Control', 'public, max-age=604800, immutable');
    // May be shown on the site even when it is served from another domain
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  }
  res.set('Content-Type', photo.mime);
  res.set('Content-Length', String(photo.data.length));
  return res.send(photo.data);
}));

// Upload: the request body is the image file. Gallery photos: admins.
// Diary photos: teachers (always for their own class) and admins.
router.post(
  '/',
  requireAuth,
  requireRole('teacher', 'admin'),
  limits.uploads,
  express.raw({ type: () => true, limit: MAX_BYTES }),
  validate(schemas.photoUpload, 'query'),
  wrap(async (req, res) => {
    const { kind, category, label, width, height } = req.valid.query;
    let { classroom } = req.valid.query;

    if (kind === 'gallery') {
      if (req.user.role !== 'admin') return res.status(403).json({ message: 'Only the school office can add gallery photos' });
      if (!category) return res.status(400).json({ message: 'Choose an album for the photo', field: 'category' });
    } else {
      if (req.user.role === 'teacher') classroom = req.user.classroom;
      if (!classroom) return res.status(400).json({ message: 'Choose a classroom for the photo', field: 'classroom' });
    }

    const data = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const mime = sniff(data);
    if (!mime) return res.status(415).json({ message: 'Upload a JPEG, PNG or WebP photo' });

    const photo = await Photo.create({
      kind,
      category: kind === 'gallery' ? category : undefined,
      label,
      classroom: kind === 'diary' ? classroom : undefined,
      mime,
      width,
      height,
      size: data.length,
      data,
      uploadedBy: req.user._id,
    });
    res.status(201).json(photo.toPublicJSON());
  })
);

router.patch('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), validate(schemas.photoEdit), wrap(async (req, res) => {
  const photo = await Photo.findOne({ _id: req.valid.params.id, kind: 'gallery' });
  if (!photo) return res.status(404).json({ message: 'Photo not found' });
  const { category, label } = req.valid.body;
  if (category !== undefined) photo.category = category;
  if (label !== undefined) photo.label = label;
  await photo.save();
  res.json(photo.toPublicJSON());
}));

// Admins delete any photo; a teacher deletes the diary photos they uploaded.
router.delete('/:id', requireAuth, requireRole('teacher', 'admin'), validate(schemas.id, 'params'), wrap(async (req, res) => {
  const filter = { _id: req.valid.params.id };
  if (req.user.role === 'teacher') Object.assign(filter, { kind: 'diary', uploadedBy: req.user._id });
  await Photo.deleteOne(filter);
  // Take it out of any diary page it was on
  await Diary.updateMany({}, { $pull: { photos: new mongoose.Types.ObjectId(req.valid.params.id) } });
  res.json({ ok: true });
}));

module.exports = router;
module.exports.canSeeClass = canSeeClass;
module.exports.sniff = sniff;
