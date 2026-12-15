const router = require('express').Router();
const mongoose = require('mongoose');
const Event = require('../models/Event');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');

// Public: events from a month ago onwards, soonest first
router.get('/', wrap(async (_req, res) => {
  const from = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  // Events start at most a year before they end, so this catches every one still running
  const yearBack = new Date(Date.now() - 366 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const items = await Event.find({ date: mongoose.trusted({ $gte: yearBack }) }).sort({ date: 1 }).limit(1000);
  // An event counts while its last day has not passed
  res.json(items.filter((e) => (e.endDate || e.date) >= from));
}));

// iCalendar text: one event, or the whole calendar to subscribe to.
const esc = (s = '') => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const compact = (d) => d.replace(/-/g, '');
function nextDay(d) {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + 1);
  return x.toISOString().slice(0, 10);
}
function toIcs(events) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Happy Little Leaders//School Calendar//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Happy Little Leaders',
  ];
  for (const e of events) {
    const where = e.branch && e.branch !== 'Both' ? `${e.branch} campus` : 'Both campuses';
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e._id}@happylittleleaders`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`,
      // All-day events end on the morning after their last day
      `DTEND;VALUE=DATE:${compact(nextDay(e.endDate || e.date))}`,
      `SUMMARY:${esc(e.title)}`,
      `LOCATION:${esc(where)}`,
      ...(e.notes ? [`DESCRIPTION:${esc(e.notes)}`] : []),
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

router.get('/calendar.ics', wrap(async (_req, res) => {
  const items = await Event.find().sort({ date: 1 }).limit(1000);
  res.set('Content-Type', 'text/calendar; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="happy-little-leaders.ics"');
  res.set('Cache-Control', 'public, max-age=3600');
  res.send(toIcs(items));
}));

router.get('/:id/event.ics', validate(schemas.id, 'params'), wrap(async (req, res) => {
  const item = await Event.findById(req.valid.params.id);
  if (!item) return res.status(404).json({ message: 'Event not found' });
  res.set('Content-Type', 'text/calendar; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${item.date}.ics"`);
  return res.send(toIcs([item]));
}));

router.post('/', requireAuth, requireRole('admin'), validate(schemas.event), wrap(async (req, res) => {
  const item = await Event.create(req.valid.body);
  res.status(201).json(item);
}));

router.patch('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), validate(schemas.event), wrap(async (req, res) => {
  const item = await Event.findByIdAndUpdate(
    req.valid.params.id,
    { ...req.valid.body, ...(req.valid.body.endDate ? {} : { $unset: { endDate: 1 } }) },
    { new: true, runValidators: true }
  );
  if (!item) return res.status(404).json({ message: 'Event not found' });
  return res.json(item);
}));

router.delete('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), wrap(async (req, res) => {
  await Event.findByIdAndDelete(req.valid.params.id);
  res.json({ ok: true });
}));

module.exports = router;
module.exports.toIcs = toIcs;
