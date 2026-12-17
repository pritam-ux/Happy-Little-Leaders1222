const router = require('express').Router();
const { recordActivity } = require('../lib/activity');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const config = require('../config');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const { mailReady, sendMail } = require('../lib/mailer');
const { codeEmail, changedEmail } = require('../lib/resetEmail');
const { setSession, clearSession, requireAuth } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');
const limits = require('../lib/limits');

const BAD_LOGIN = 'Email or password is incorrect';
// Compared against when the email is unknown, so a missing account takes as
// long to reject as a wrong password (no way to probe which emails exist).
const DUMMY_HASH = bcrypt.hashSync('no-such-account', 12);

// Public sign-up always creates a parent account. Teachers and admins are
// created by an admin (POST /api/users), never by ticking a box on a form.
router.post('/register', limits.register, validate(schemas.register), wrap(async (req, res) => {
  const { name, email, password, childName, phone } = req.valid.body;
  if (await User.exists({ email })) return res.status(409).json({ message: 'An account with this email already exists' });
  const user = await User.create({ name, email, passwordHash: await User.hashPassword(password), role: 'parent', childName, phone });
  setSession(res, user);
  res.status(201).json({ user: user.toSafeJSON() });
}));

router.post('/login', limits.login, validate(schemas.login), wrap(async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email });
  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    return res.status(401).json({ message: BAD_LOGIN });
  }
  if (user.isLocked()) {
    return res.status(429).json({ message: `Too many wrong passwords. This account is locked for ${User.LOCK_MINUTES} minutes.` });
  }
  if (!(await user.verifyPassword(password))) {
    await user.recordFailedLogin();
    return res.status(401).json({ message: BAD_LOGIN });
  }
  await user.recordLogin();
  setSession(res, user);
  await recordActivity(user, 'login');
  res.json({ user: user.toSafeJSON() });
}));

router.post('/logout', (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

// Ends every session for this account, on every device.
router.post('/logout-all', requireAuth, wrap(async (req, res) => {
  req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
  await req.user.save();
  clearSession(res);
  res.json({ ok: true });
}));

router.post('/change-password', requireAuth, limits.login, validate(schemas.changePassword), wrap(async (req, res) => {
  const { currentPassword, newPassword } = req.valid.body;
  if (!(await req.user.verifyPassword(currentPassword))) return res.status(401).json({ message: 'Current password is incorrect' });
  req.user.passwordHash = await User.hashPassword(newPassword);
  req.user.passwordChangedAt = new Date();
  req.user.tokenVersion = (req.user.tokenVersion || 0) + 1; // signs out other devices
  await req.user.save();
  setSession(res, req.user);
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------------
// Forgot password: a 6-digit code is emailed to the account's address.
//   1. POST /forgot-password  { email }                    -> sends the code
//   2. POST /verify-reset-code { email, code }             -> checks it (optional step for the UI)
//   3. POST /reset-password   { email, code, newPassword } -> sets the password and signs in
// The reply to step 1 is the same whether or not the email has an account, so
// the form can't be used to find out who is registered.
// ---------------------------------------------------------------------------
const SENT = {
  ok: true,
  message: `If that email has an account, we've sent it a 6-digit code. It works for ${PasswordReset.CODE_MINUTES} minutes.`,
};
const BAD_CODE = 'That code is wrong or has expired. Check the latest email, or ask for a new code.';

const hashCode = (code) => crypto.createHash('sha256').update(`${config.jwtSecret}:${code}`).digest('hex');
const sameHash = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Without email settings, a local copy of the site prints the code in the
// server terminal so the flow can still be tried. Never on the live site.
const printCodeLocally = !config.isProd && !config.isTest;

router.post('/forgot-password', limits.passwordReset, validate(schemas.forgotPassword), wrap(async (req, res) => {
  if (!mailReady() && !printCodeLocally) {
    return res.status(503).json({ message: "Password reset by email isn't set up yet. Please call the school office to reset your password." });
  }
  const user = await User.findOne({ email: req.valid.body.email });
  if (!user) return res.json(SENT);

  // One code per account at a time; a new request replaces the old code,
  // but not more often than once a minute.
  const existing = await PasswordReset.findOne({ user: user._id });
  if (existing && Date.now() - existing.updatedAt.getTime() < PasswordReset.RESEND_SECONDS * 1000) {
    return res.json(SENT);
  }
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  await PasswordReset.findOneAndUpdate(
    { user: user._id },
    { codeHash: hashCode(code), expiresAt: new Date(Date.now() + PasswordReset.CODE_MINUTES * 60 * 1000), attempts: 0 },
    { upsert: true, setDefaultsOnInsert: true }
  );

  if (!mailReady()) {
    console.log(`[local only] Password reset code for ${user.email}: ${code} (add SMTP settings to send it by email)`);
    return res.json(SENT);
  }
  try {
    await sendMail({ to: user.email, ...codeEmail({ name: user.name, code, minutes: PasswordReset.CODE_MINUTES }) });
  } catch (err) {
    await PasswordReset.deleteOne({ user: user._id }); // the code never arrived, so don't keep it
    console.error('Could not send the password reset email:', err.message);
    return res.status(502).json({ message: "We couldn't send the email just now. Please try again in a few minutes." });
  }
  res.json(SENT);
}));

/** The user's live reset entry if `code` matches it; counts wrong tries and drops the code after too many. */
async function checkCode(email, code) {
  const user = await User.findOne({ email });
  if (!user) return null;
  const reset = await PasswordReset.findOne({ user: user._id });
  if (!reset || reset.expiresAt <= new Date()) return null;
  if (!sameHash(hashCode(code), reset.codeHash)) {
    reset.attempts += 1;
    if (reset.attempts >= PasswordReset.MAX_ATTEMPTS) await reset.deleteOne();
    else await reset.save();
    return null;
  }
  return { user, reset };
}

router.post('/verify-reset-code', limits.resetCode, validate(schemas.verifyResetCode), wrap(async (req, res) => {
  const match = await checkCode(req.valid.body.email, req.valid.body.code);
  if (!match) return res.status(400).json({ message: BAD_CODE });
  res.json({ ok: true });
}));

router.post('/reset-password', limits.resetCode, validate(schemas.resetPassword), wrap(async (req, res) => {
  const { email, code, newPassword } = req.valid.body;
  const match = await checkCode(email, code);
  if (!match) return res.status(400).json({ message: BAD_CODE });
  const { user, reset } = match;

  user.passwordHash = await User.hashPassword(newPassword);
  user.passwordChangedAt = new Date();
  user.tokenVersion = (user.tokenVersion || 0) + 1; // signs out every other device
  user.failedLogins = 0; // a lockout from wrong guesses ends with the reset
  user.lockUntil = undefined;
  await user.save();
  await reset.deleteOne(); // each code works once

  if (mailReady()) {
    sendMail({ to: user.email, ...changedEmail({ name: user.name }) })
      .catch((err) => console.error('Could not send the password-changed email:', err.message));
  }
  setSession(res, user);
  res.json({ user: user.toSafeJSON() });
}));

// Admissions document checklist, stored with the account.
router.put('/checklist', requireAuth, validate(schemas.docChecklist), wrap(async (req, res) => {
  req.user.docChecklist = [...new Set(req.valid.body.items)];
  await req.user.save();
  res.json({ items: req.user.docChecklist });
}));

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

module.exports = router;
