const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    term: { type: String, required: true, trim: true, maxlength: 40 },
    summary: { type: String, maxlength: 2000 },
    // Skill name -> score out of 5 (reading, writing, math, art, social, ...)
    skills: { type: Map, of: { type: Number, min: 0, max: 5 } },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { flattenMaps: true } }
);

module.exports = mongoose.model('Report', reportSchema);
