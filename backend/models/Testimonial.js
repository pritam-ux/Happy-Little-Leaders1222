const mongoose = require('mongoose');

// A review written by a parent from their dashboard. Nothing is shown on the
// public site until an admin approves it.
const testimonialSchema = new mongoose.Schema(
  {
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    // How the parent wants to be named, e.g. "Sneha R."
    displayName: { type: String, required: true, trim: true, maxlength: 40 },
    text: { type: String, required: true, trim: true, maxlength: 400 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    status: { type: String, enum: ['pending', 'approved', 'hidden'], default: 'pending', index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Testimonial', testimonialSchema);
