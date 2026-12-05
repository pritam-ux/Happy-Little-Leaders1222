const router = require('express').Router();
const Newsletter = require('../models/Newsletter');
const { schemas, validate, wrap } = require('../lib/validate');
const limits = require('../lib/limits');

router.post('/', limits.forms, validate(schemas.newsletter), wrap(async (req, res) => {
  const { email } = req.valid.body;
  await Newsletter.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
  res.status(201).json({ ok: true });
}));

module.exports = router;
