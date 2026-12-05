const mongoose = require('mongoose');
const config = require('./config');
const User = require('./models/User');
const Announcement = require('./models/Announcement');

// The sample logins that used to be created on every start. Their passwords
// are printed on the public login page of older builds, so in production any
// of them still using that password is removed at startup.
const DEMO_USERS = [
  { name: 'Admin User', email: 'admin@hll.com', password: 'admin123', role: 'admin' },
  { name: 'Teacher Priya', email: 'teacher@hll.com', password: 'teacher123', role: 'teacher', classroom: 'Nursery A' },
  { name: 'Parent Ravi', email: 'parent@hll.com', password: 'parent123', role: 'parent', childName: 'Aarav', classroom: 'Nursery A' },
];

let memoryServer;

async function connect() {
  const options = { serverSelectionTimeoutMS: 8000, maxPoolSize: 10 };
  if (config.isProd) {
    // Never fall back to a throwaway database in production: enquiries would vanish on restart
    await mongoose.connect(config.mongoUri, options);
    return 'external';
  }
  try {
    await mongoose.connect(config.mongoUri || 'mongodb://127.0.0.1:27017/happy_little_leaders', { ...options, serverSelectionTimeoutMS: 2500 });
    return 'external';
  } catch {
    console.warn('No MongoDB reachable; starting a temporary in-memory database (development only, data is lost on restart).');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri());
    return 'in-memory';
  }
}

async function removeDemoAccounts() {
  for (const demo of DEMO_USERS) {
    const user = await User.findOne({ email: demo.email });
    if (user && (await user.verifyPassword(demo.password))) {
      await user.deleteOne();
      console.warn(`Removed sample account ${demo.email}: it still had its published password.`);
    }
  }
}

async function ensureAdmin() {
  if (await User.exists({ role: 'admin' })) return;
  if (!config.adminEmail || !config.adminPassword) {
    console.warn('No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD and restart to create the first one.');
    return;
  }
  if (config.adminPassword.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');
  await User.create({
    name: 'School Admin',
    email: config.adminEmail,
    passwordHash: await User.hashPassword(config.adminPassword),
    role: 'admin',
  });
  console.log(`Created the first admin account for ${config.adminEmail}. You can now remove ADMIN_PASSWORD from the environment.`);
}

async function seedDemo() {
  for (const { password, ...fields } of DEMO_USERS) {
    if (await User.exists({ email: fields.email })) continue;
    await User.create({ ...fields, passwordHash: await User.hashPassword(password) });
  }
  if ((await Announcement.countDocuments()) === 0) {
    await Announcement.create([
      { title: 'Welcome to the new term!', body: "Classes resume on Monday. Please pack your child's water bottle.", audience: 'all' },
      { title: 'Annual Day Practice', body: 'Practice sessions begin next week for our annual day performance.', audience: 'parents' },
    ]);
  }
}

/** Connect, then put the accounts into a safe state for this environment. */
async function start() {
  const kind = await connect();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // build indexes (unique emails etc.)
  if (config.isProd) {
    await removeDemoAccounts();
    await ensureAdmin();
  } else if (config.seedDemo) {
    await seedDemo();
  }
  return kind;
}

async function stop() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

module.exports = { start, stop, seedDemo, removeDemoAccounts, ensureAdmin, DEMO_USERS };
