const router = require('express').Router();
const mongoose = require('mongoose');
const Activity = require('../models/Activity');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');
const { buildDigest, renderDigest, sendDigest, digestRecipients } = require('../lib/digest');
const { mailReady } = require('../lib/mailer');

const ACTIONS = ['login', 'attendance', 'report', 'announcement', 'diary'];
const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
const emptyCounts = () => Object.fromEntries(ACTIONS.map((a) => [a, 0]));

/**
 * The principal's view of what every teacher has done: a summary per teacher
 * (including teachers who have done nothing), a day-by-day count, and the
 * latest entries. Admins only. ?days=1..365 (default 30), ?teacherId= narrows
 * the day counts and the feed to one teacher.
 */
router.get('/', requireAuth, requireRole('admin'), validate(schemas.activityQuery, 'query'), wrap(async (req, res) => {
  const { days, teacherId } = req.valid.query;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  since.setUTCHours(0, 0, 0, 0);

  const teachers = await User.find({ role: 'teacher' }).sort({ name: 1 }).limit(500);
  const entries = await Activity.find({ createdAt: mongoose.trusted({ $gte: since }) })
    .sort({ createdAt: -1 })
    .limit(20000)
    .lean();

  // Per teacher
  const byTeacher = new Map(
    teachers.map((t) => [String(t._id), { counts: emptyCounts(), days: new Set(), lastActiveAt: null, lastLoginAt: null }])
  );
  for (const e of entries) {
    const s = byTeacher.get(String(e.actor));
    if (!s) continue; // account since deleted or no longer a teacher
    s.counts[e.action] += 1;
    s.days.add(dayKey(e.createdAt));
    if (!s.lastActiveAt) s.lastActiveAt = e.createdAt; // entries are newest first
    if (e.action === 'login' && !s.lastLoginAt) s.lastLoginAt = e.createdAt;
  }

  // Day by day, oldest first, every day in the range present
  const focus = teacherId ? entries.filter((e) => String(e.actor) === teacherId) : entries;
  const daily = new Map();
  for (let d = new Date(since); d <= new Date(); d.setUTCDate(d.getUTCDate() + 1)) {
    daily.set(dayKey(d), { date: dayKey(d), ...emptyCounts() });
  }
  for (const e of focus) {
    const row = daily.get(dayKey(e.createdAt));
    if (row) row[e.action] += 1;
  }

  // Latest entries, with the child's name looked up (it is stored encrypted)
  const latest = focus.slice(0, 150);
  const studentIds = [...new Set(latest.filter((e) => e.studentId).map((e) => String(e.studentId)))];
  const students = studentIds.length
    ? await User.find({ _id: mongoose.trusted({ $in: studentIds }) })
    : [];
  const childOf = new Map(students.map((s) => [String(s._id), s.childName || s.name]));
  const teacherName = new Map(teachers.map((t) => [String(t._id), t.name]));

  res.json({
    since,
    days,
    teachers: teachers.map((t) => {
      const s = byTeacher.get(String(t._id));
      return {
        id: t._id,
        name: t.name,
        email: t.email,
        classroom: t.classroom,
        counts: s.counts,
        activeDays: s.days.size,
        lastActiveAt: s.lastActiveAt,
        lastLoginAt: s.lastLoginAt,
      };
    }),
    daily: [...daily.values()],
    feed: latest.map((e) => ({
      id: e._id,
      at: e.createdAt,
      action: e.action,
      detail: e.detail,
      classroom: e.classroom,
      teacher: { id: e.actor, name: teacherName.get(String(e.actor)) || 'Former teacher' },
      student: e.studentId ? childOf.get(String(e.studentId)) || null : null,
    })),
  });
}));

// The weekly summary: preview it, or email it now
router.get('/digest', requireAuth, requireRole('admin'), wrap(async (_req, res) => {
  const data = await buildDigest();
  res.json({ ...data, ...renderDigest(data), recipients: await digestRecipients(), emailReady: mailReady() });
}));

router.post('/digest/send', requireAuth, requireRole('admin'), wrap(async (_req, res) => {
  if (!mailReady()) return res.status(503).json({ message: 'Email is not set up on the server yet. Add the SMTP settings first.' });
  try {
    return res.json({ ok: true, ...(await sendDigest()) });
  } catch (err) {
    console.error('Summary email failed:', err.message);
    return res.status(502).json({ message: 'The email could not be sent. Check the SMTP settings and try again.' });
  }
}));

module.exports = router;
