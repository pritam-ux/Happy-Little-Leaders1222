const router = require('express').Router();
const { recordActivity } = require('../lib/activity');
const mongoose = require('mongoose');
const Report = require('../models/Report');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');

router.get('/', requireAuth, validate(schemas.reportQuery, 'query'), wrap(async (req, res) => {
  const filter = {};
  if (req.user.role === 'parent') {
    filter.studentId = req.user._id;
  } else if (req.user.role === 'teacher') {
    // Only reports for children in this teacher's classroom
    const ids = await User.find({ role: 'parent', classroom: req.user.classroom || '__none__' }).distinct('_id');
    filter.studentId = req.valid.query.studentId
      ? ids.find((id) => id.equals(req.valid.query.studentId)) || null
      : mongoose.trusted({ $in: ids });
  } else if (req.valid.query.studentId) {
    filter.studentId = req.valid.query.studentId;
  }
  const items = await Report.find(filter).sort({ createdAt: 1 }).limit(500);
  res.json(items);
}));

router.post('/', requireAuth, requireRole('teacher', 'admin'), validate(schemas.report), wrap(async (req, res) => {
  const { studentId, term, summary, skills } = req.valid.body;
  const student = await User.findOne({ _id: studentId, role: 'parent' });
  if (!student) return res.status(404).json({ message: 'Student not found' });
  if (req.user.role === 'teacher' && student.classroom !== req.user.classroom) {
    return res.status(403).json({ message: 'This child is not in your classroom' });
  }
  const item = await Report.create({ studentId, term, summary, skills, teacherId: req.user._id });
  await recordActivity(req.user, 'report', { studentId, classroom: student.classroom, detail: term });
  res.status(201).json(item);
}));

module.exports = router;
