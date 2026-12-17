const mongoose = require('mongoose');

// One fee owed by a family (a term's tuition, transport, an event), and
// whether the school has received it. A record only: no online payment.
const feeSchema = new mongoose.Schema(
  {
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    // Whole rupees
    amount: { type: Number, required: true, min: 0, max: 10000000 },
    dueDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    paidOn: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    note: { type: String, maxlength: 200 },
  },
  { timestamps: true }
);

feeSchema.index({ dueDate: 1 });

module.exports = mongoose.model('Fee', feeSchema);
