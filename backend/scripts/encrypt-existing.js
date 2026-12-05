// One-off: encrypts personal details that were saved before encryption was
// switched on. Safe to run more than once; already-encrypted values are skipped.
// Run with the production MONGO_URI and DATA_ENCRYPTION_KEY set: npm run encrypt-existing
const mongoose = require('mongoose');
const config = require('../config');
const { isEncrypted, encrypt } = require('../lib/fieldCrypto');

const TARGETS = {
  User: ['phone', 'childName'],
  Inquiry: ['phone', 'email', 'message', 'childName'],
  Visit: ['phone', 'childName', 'notes'],
};

(async () => {
  if (!config.dataKey) throw new Error('DATA_ENCRYPTION_KEY is not set');
  if (!config.mongoUri) throw new Error('MONGO_URI is not set');
  await mongoose.connect(config.mongoUri);
  for (const [model, fields] of Object.entries(TARGETS)) {
    const collection = require(`../models/${model}`).collection;
    let changed = 0;
    for await (const doc of collection.find({})) {
      const update = {};
      for (const f of fields) {
        if (typeof doc[f] === 'string' && doc[f] && !isEncrypted(doc[f])) update[f] = encrypt(doc[f]);
      }
      if (Object.keys(update).length) {
        await collection.updateOne({ _id: doc._id }, { $set: update });
        changed += 1;
      }
    }
    console.log(`${model}: encrypted ${changed} record(s)`);
  }
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
