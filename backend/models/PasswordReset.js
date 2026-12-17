const mongoose = require('mongoose');

// A one-time code for "Forgot password". Only a hash of the code is stored,
// never the code itself. MongoDB deletes each document on its own once
// expiresAt passes (TTL index), so stale codes don't pile up.
const passwordResetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
  },
  { timestamps: true }
);

passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('PasswordReset', passwordResetSchema);
module.exports.CODE_MINUTES = 10;
module.exports.MAX_ATTEMPTS = 5;
module.exports.RESEND_SECONDS = 60;
