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
    // 24-hour "HH:MM" when booked through the slot picker (preferredDate is then YYYY-MM-DD)
    slotTime: { type: String, maxlength: 5 },
    notes: encrypted(),
  },
  { timestamps: true, toJSON: { getters: true }, toObject: { getters: true } }
);

visitSchema.index({ createdAt: -1 });
// One booking per campus, day and slot, enforced by the database itself, so two
// parents clicking the same slot at the same moment can't both get it.
visitSchema.index(
  { branch: 1, preferredDate: 1, slotTime: 1 },
  { unique: true, partialFilterExpression: { slotTime: { $type: 'string' } } }
);

module.exports = mongoose.model('Visit', visitSchema);
