const mongoose = require('mongoose');

// A classroom's day, written by its teacher and read by its families.
// One entry per classroom per day; saving again updates it.
const SECTIONS = ['theme', 'story', 'music', 'art', 'outdoor', 'snack', 'note'];

const diarySchema = new mongoose.Schema(
  {
    classroom: { type: String, required: true, trim: true, maxlength: 40 },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    sections: Object.fromEntries(SECTIONS.map((k) => [k, { type: String, maxlength: 600 }])),
    photos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Photo' }],
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, maxlength: 80 },
  },
  { timestamps: true }
);

diarySchema.index({ classroom: 1, date: -1 }, { unique: true });

module.exports = mongoose.model('Diary', diarySchema);
module.exports.SECTIONS = SECTIONS;
