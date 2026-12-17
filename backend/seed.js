// Adds sample announcements to a development database (no accounts).
// Refuses to run against production.
const config = require('./config');
const db = require('./db');

(async () => {
  if (config.isProd) {
    console.error('seed.js is for development only and will not run in production.');
    process.exit(1);
  }
  await db.start();
  await db.seedDemo();
  await db.stop();
  console.log('Sample data ready.');
})();
