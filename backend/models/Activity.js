const mongoose = require('mongoose');

// One line in the teachers' activity log, shown on the principal's page.
// Holds references and short labels only: no child names or contact details,
// those are looked up (and decrypted) when the log is read.
const activitySchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: ['login', 'attendance', 'report', 'announcement', 'diary'], required: true },
    classroom: { type: String, maxlength: 40 },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Short description: attendance status, report term, announcement title, diary day
    detail: { type: String, maxlength: 140 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ actor: 1, createdAt: -1 });
// Keep a year of history
activitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });

module.exports = mongoose.model('Activity', activitySchema);
