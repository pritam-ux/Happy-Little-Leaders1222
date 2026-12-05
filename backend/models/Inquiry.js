const mongoose = require('mongoose');
const { encrypted } = require('../lib/fieldCrypto');

// Contact details and anything about the child are encrypted at rest.
const inquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: encrypted({ required: true }),
    email: encrypted(),
    message: encrypted(),
    childName: encrypted(),
    childAge: { type: String, maxlength: 10 },
    program: { type: String, maxlength: 40 },
    campus: { type: String, maxlength: 40 },
    intent: { type: String, enum: ['enquiry', 'visit'], default: 'enquiry' },
    source: { type: String, enum: ['contact', 'admissions'], default: 'contact' },
  },
  { timestamps: true, toJSON: { getters: true }, toObject: { getters: true } }
);

inquirySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Inquiry', inquirySchema);
