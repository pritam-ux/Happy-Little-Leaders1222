// Checks that MONGO_URI (from backend/.env or the environment) reaches a real
// MongoDB database: `npm run db:check`. Never prints the password.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');

const uri = process.env.MONGO_URI || '';
const safe = uri.replace(/(mongodb(?:\+srv)?:\/\/)[^@/]*@/, '$1***@').replace(/\?.*$/, '');

(async () => {
  if (!uri) {
    console.error('MONGO_URI is not set. Put your connection string in backend/.env as MONGO_URI=...');
    process.exit(1);
  }
  console.log(`Connecting to ${safe} ...`);
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    const db = mongoose.connection.db;
    await db.command({ ping: 1 });
    const collections = (await db.listCollections().toArray()).map((c) => c.name).sort();
    console.log(`Connected. Database "${db.databaseName}" is reachable.`);
    console.log(collections.length ? `Collections: ${collections.join(', ')}` : 'It is empty; the backend creates its collections on first start.');
    await mongoose.disconnect();
  } catch (err) {
    console.error(`Could not connect: ${err.message}`);
    if (/auth/i.test(err.message)) console.error('Check the database username and password in the connection string.');
    else if (/whitelist|IP|timed out|ENOTFOUND|querySrv/i.test(err.message)) {
      console.error('Check Network Access in Atlas allows this computer (or 0.0.0.0/0), and that the address is copied exactly.');
    }
    process.exit(1);
  }
})();
