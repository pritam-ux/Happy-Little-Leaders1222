const Activity = require('../models/Activity');

/**
 * Notes something a teacher did, for the principal's activity page.
 * Only teachers are tracked. Never throws: a failed log entry must not
 * stop the attendance or report it describes from being saved.
 */
async function recordActivity(user, action, { studentId, classroom, detail } = {}) {
  if (!user || user.role !== 'teacher') return;
  try {
    await Activity.create({
      actor: user._id,
      action,
      studentId,
      classroom: classroom || user.classroom,
      detail: detail ? String(detail).slice(0, 140) : undefined,
    });
  } catch (err) {
    console.error('Could not record teacher activity:', err.message);
  }
}

module.exports = { recordActivity };
