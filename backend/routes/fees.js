const router = require('express').Router();
const Fee = require('../models/Fee');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schemas, validate, wrap } = require('../lib/validate');

/**
 * Fee records. A family sees only its own; admins see everyone's
 * (?parentId= for one family), with the family's name attached.
 */
router.get('/', requireAuth, requireRole('parent', 'admin'), validate(schemas.feeQuery, 'query'), wrap(async (req, res) => {
  if (req.user.role === 'parent') {
    const fees = await Fee.find({ parent: req.user._id }).sort({ dueDate: -1 }).limit(200);
    return res.json(fees);
  }
  const filter = req.valid.query.parentId ? { parent: req.valid.query.parentId } : {};
  const fees = await Fee.find(filter).sort({ dueDate: -1 }).limit(2000).lean();
  const parents = await User.find({ role: 'parent' }).limit(2000);
  const who = new Map(parents.map((p) => [String(p._id), { name: p.name, childName: p.childName, classroom: p.classroom }]));
  return res.json(fees.map((f) => ({ ...f, family: who.get(String(f.parent)) || { name: 'Former family' } })));
}));

router.post('/', requireAuth, requireRole('admin'), validate(schemas.fee), wrap(async (req, res) => {
  const { parentId, ...fields } = req.valid.body;
  if (!(await User.exists({ _id: parentId, role: 'parent' }))) return res.status(404).json({ message: 'Family not found' });
  const fee = await Fee.create({ ...fields, parent: parentId });
  return res.status(201).json(fee);
}));

router.patch('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), validate(schemas.feeEdit), wrap(async (req, res) => {
  const fee = await Fee.findById(req.valid.params.id);
  if (!fee) return res.status(404).json({ message: 'Fee not found' });
  const { paidOn, ...rest } = req.valid.body;
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) fee[k] = v;
  if (paidOn === null) fee.paidOn = undefined;
  else if (paidOn) fee.paidOn = paidOn;
  await fee.save();
  return res.json(fee);
}));

router.delete('/:id', requireAuth, requireRole('admin'), validate(schemas.id, 'params'), wrap(async (req, res) => {
  await Fee.findByIdAndDelete(req.valid.params.id);
  res.json({ ok: true });
}));

module.exports = router;
