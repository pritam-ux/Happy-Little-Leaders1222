const router = require('express').Router();
const { recordActivity } = require('../lib/activity');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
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

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

module.exports = router;
