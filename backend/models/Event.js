const mongoose = require('mongoose');

// A date on the school calendar: holidays, parent–teacher meetings, celebrations.
const KINDS = ['holiday', 'meeting', 'celebration', 'event'];

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    // Last day, for events longer than a day (holidays, breaks)
    endDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    kind: { type: String, enum: KINDS, default: 'event' },
    branch: { type: String, enum: ['Both', 'Chintalkunta', 'Vanasthalipuram'], default: 'Both' },
    notes: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

eventSchema.index({ date: 1 });

module.exports = mongoose.model('Event', eventSchema);
module.exports.KINDS = KINDS;
