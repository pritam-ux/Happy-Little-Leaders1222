const mongoose = require('mongoose');
const { encrypted } = require('../lib/fieldCrypto');

const visitSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: encrypted({ required: true }),
    childName: encrypted(),
    preferredDate: { type: String, required: true, maxlength: 40 },
    preferredTime: { type: String, maxlength: 20 },
    branch: { type: String, enum: ['Chintalkunta', 'Vanasthalipuram'], required: true },
    notes: encrypted(),
  },
  { timestamps: true, toJSON: { getters: true }, toObject: { getters: true } }
);

visitSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Visit', visitSchema);
