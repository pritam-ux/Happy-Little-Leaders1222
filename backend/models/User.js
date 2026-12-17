const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { encrypted } = require('../lib/fieldCrypto');

const BCRYPT_COST = 12;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['parent', 'teacher', 'admin'], default: 'parent', index: true },
    childName: encrypted(),
    classroom: { type: String, trim: true, maxlength: 40 },
    phone: encrypted(),
    // Raised whenever old sessions must stop working (password or role change, log out everywhere)
    tokenVersion: { type: Number, default: 0 },
    failedLogins: { type: Number, default: 0 },
    lockUntil: { type: Date },
    passwordChangedAt: { type: Date },
    // Admissions page: which documents the parent has ready (kept with the account, so it
    // survives a new browser, another device, or clearing the browser's history)
    docChecklist: { type: [{ type: String, maxlength: 40 }], default: undefined },
  },
  { timestamps: true, toJSON: { getters: true }, toObject: { getters: true } }
);

userSchema.statics.hashPassword = function (plain) {
  return bcrypt.hash(plain, BCRYPT_COST);
};

userSchema.methods.verifyPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.isLocked = function () {
  return Boolean(this.lockUntil && this.lockUntil > new Date());
};

/** Count a wrong password; after MAX_FAILED_LOGINS the account locks for LOCK_MINUTES. */
userSchema.methods.recordFailedLogin = async function () {
  this.failedLogins = (this.failedLogins || 0) + 1;
  if (this.failedLogins >= MAX_FAILED_LOGINS) {
    this.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
    this.failedLogins = 0;
  }
  await this.save();
};

userSchema.methods.recordLogin = async function () {
  if (!this.failedLogins && !this.lockUntil) return;
  this.failedLogins = 0;
  this.lockUntil = undefined;
  await this.save();
};

userSchema.methods.toSafeJSON = function () {
  const { _id, name, email, role, childName, classroom, phone, createdAt, docChecklist } = this;
  return { id: _id, name, email, role, childName, classroom, phone, createdAt, docChecklist: docChecklist || [] };
};

module.exports = mongoose.model('User', userSchema);
module.exports.LOCK_MINUTES = LOCK_MINUTES;
