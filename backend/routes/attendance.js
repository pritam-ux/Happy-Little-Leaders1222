const router = require('express').Router();
const { recordActivity } = require('../lib/activity');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');

router.get('/', requireAuth, validate(schemas.attendanceQuery, 'query'), wrap(async (req, res) => {
  const { studentId, classroom } = req.valid.query;
  const filter = {};
  if (req.user.role === 'parent') {
    filter.studentId = req.user._id; // a parent only ever sees their own child, whatever the query says
  } else {
    if (studentId) filter.studentId = studentId;
    if (classroom) filter.classroom = classroom;
    // A teacher is limited to their own classroom
    if (req.user.role === 'teacher') filter.classroom = req.user.classroom || '__none__';
  }
  const records = await Attendance.find(filter).sort({ date: -1 }).limit(req.user.role === 'parent' ? 60 : 500);
  res.json(records);
}));

router.post('/', requireAuth, requireRole('teacher', 'admin'), validate(schemas.attendance), wrap(async (req, res) => {
  const { studentId, date, status, classroom, note } = req.valid.body;
  const student = await User.findOne({ _id: studentId, role: 'parent' });
  if (!student) return res.status(404).json({ message: 'Student not found' });
  if (req.user.role === 'teacher' && student.classroom !== req.user.classroom) {
    return res.status(403).json({ message: 'This child is not in your classroom' });
  }
  const record = await Attendance.findOneAndUpdate(
    { studentId, date },
    { status, classroom: classroom || student.classroom, note, markedBy: req.user._id },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );
  await recordActivity(req.user, 'attendance', { studentId, classroom: record.classroom, detail: `${status || 'present'} on ${date}` });
  res.status(201).json(record);
}));

module.exports = router;
