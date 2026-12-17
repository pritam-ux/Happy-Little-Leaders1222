const mongoose = require('mongoose');

// A photo uploaded from a dashboard, stored in the database so it survives
// redeploys (the host's disk is wiped on every deploy).
//   gallery: public, shown on the Gallery page under `category`
//   diary:   private, shown only to the families and staff of `classroom`
const photoSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['gallery', 'diary'], required: true, index: true },
    category: { type: String, trim: true, maxlength: 40 },
    label: { type: String, trim: true, maxlength: 120 },
    classroom: { type: String, trim: true, maxlength: 40 },
    mime: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true },
    width: { type: Number },
    height: { type: Number },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true, select: false },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

photoSchema.index({ kind: 1, createdAt: -1 });

photoSchema.methods.toPublicJSON = function () {
  const { _id, kind, category, label, classroom, width, height, createdAt } = this;
  return { id: _id, kind, category, label, classroom, width, height, createdAt, src: `/photos/${_id}/image` };
};

module.exports = mongoose.model('Photo', photoSchema);
