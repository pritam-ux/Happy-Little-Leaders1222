const config = require('./config'); // validates the environment first; throws on unsafe production settings
const app = require('./app');
const db = require('./db');
const { startDigestSchedule } = require('./lib/digest');
const { startCleanupSchedule } = require('./lib/cleanup');

(async () => {
  try {
    const kind = await db.start();
    console.log(`Database ready (${kind}).`);
  } catch (err) {
    console.error('Could not start:', err.message);
    process.exit(1);
  }
  const server = app.listen(config.port, () => console.log(`API listening on port ${config.port}`));
  startDigestSchedule();
  startCleanupSchedule();

  // Finish in-flight requests before the platform restarts or redeploys us
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down.`);
    server.close(async () => {
      await db.stop().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
})();

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});
