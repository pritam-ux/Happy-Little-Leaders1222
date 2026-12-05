const router = require('express').Router();
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');

// Admins see every account. Teachers see only the families in their own
// classroom, and only what they need for the register (no email or phone).
router.get('/', requireAuth, requireRole('admin', 'teacher'), wrap(async (req, res) => {
  if (req.user.role === 'admin') {
    const users = await User.find().sort({ createdAt: -1 }).limit(1000);
    return res.json(users.map((u) => u.toSafeJSON()));
  }
  if (!req.user.classroom) return res.json([]);
  const families = await User.find({ role: 'parent', classroom: req.user.classroom }).sort({ name: 1 }).limit(200);
  res.json(families.map((u) => ({ id: u._id, name: u.name, role: u.role, childName: u.childName, classroom: u.classroom })));
}));

// The only way to create a teacher or another admin.
router.post('/', requireAuth, requireRole('admin'), validate(schemas.createUser), wrap(async (req, res) => {
  const { password, ...fields } = req.valid.body;
  if (await User.exists({ email: fields.email })) return res.status(409).json({ message: 'An account with this email already exists' });
  const user = await User.create({ ...fields, passwordHash: await User.hashPassword(password) });
  res.status(201).json(user.toSafeJSON());
}));

async function isLastAdmin(user) {
  return user.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1;
}

router.patch('/:id/role', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), validate(schemas.role), wrap(async (req, res) => {
  const user = await User.findById(req.valid.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const { role } = req.valid.body;
  if (role !== 'admin' && (await isLastAdmin(user))) {
    return res.status(409).json({ message: 'This is the only admin account. Make someone else an admin first.' });
  }
  if (user.role !== role) {
    user.role = role;
    user.tokenVersion = (user.tokenVersion || 0) + 1; // their old session carried the old role
    await user.save();
  }
  res.json(user.toSafeJSON());
}));

router.delete('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), wrap(async (req, res) => {
  const user = await User.findById(req.valid.params.id);
  if (!user) return res.json({ ok: true });
  if (user._id.equals(req.user._id)) return res.status(409).json({ message: 'You cannot delete your own account' });
  if (await isLastAdmin(user)) return res.status(409).json({ message: 'This is the only admin account and cannot be deleted' });
  await user.deleteOne();
  res.json({ ok: true });
}));

module.exports = router;
