const mongoose = require('mongoose');
const config = require('./config');
const User = require('./models/User');
const Announcement = require('./models/Announcement');

// The sample logins older versions created. Their passwords were printed on
// the public login page, so any of them still using that password is removed
// at every start-up, on this machine and on the live site alike.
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
    // A cold start (first run, antivirus scanning the binary, OneDrive) can
    // take well over the library's 10s default
    memoryServer = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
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

/**
 * Makes sure every account named in ADMIN_EMAIL exists and is an admin.
 * Several admins: ADMIN_EMAIL=a@x.com,b@y.com with ADMIN_PASSWORD=pw-for-a,pw-for-b
 * (one password per email, same order; passwords can't contain commas).
 * Creating an account needs its password (8+ characters, a letter and a number,
 * the same rule as every other account); an account that
 * already exists keeps its own password and is only given the admin role.
 */
async function ensureAdmin() {
  const emails = config.adminEmail.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  const passwords = config.adminPassword.split(',').map((p) => p.trim());
  if (!emails.length) {
    if (!(await User.exists({ role: 'admin' }))) {
      console.warn('No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD and restart to create one.');
    }
    return;
  }
  for (const [i, email] of emails.entries()) {
    await ensureOneAdmin(email, passwords.length === 1 && emails.length === 1 ? passwords[0] : passwords[i] || '');
  }
}

async function ensureOneAdmin(email, password) {
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      console.log(`Gave ${email} the admin role.`);
    }
    return;
  }
  if (!password) {
    console.warn(`No account for ${email} yet. Give it a password in ADMIN_PASSWORD (8+ characters, a letter and a number) and restart to create it.`);
    return;
  }
  if (password.length < 8 || !/[a-z]/i.test(password) || !/[0-9]/.test(password)) {
    throw new Error(`ADMIN_PASSWORD for ${email} must be at least 8 characters with a letter and a number`);
  }
  await User.create({
    name: 'School Admin',
    email,
    passwordHash: await User.hashPassword(password),
    role: 'admin',
  });
  console.log(`Created the admin account for ${email}. You can now remove ADMIN_PASSWORD from the environment.`);
}

/**
 * Makes sure every account named in TEACHER_EMAIL exists and is a teacher.
 * TEACHER_EMAIL=a@x.com,b@y.com, TEACHER_PASSWORD=pw-a,pw-b and
 * TEACHER_CLASSROOM=Playgroup,Nursery, all in the same order.
 * A new account is created with its password. An existing account keeps its
 * password but is moved to the teacher role (signing it out everywhere, since
 * its old session carried the old role) and given the listed classroom.
 * An email that is also in ADMIN_EMAIL stays an admin; the last admin is never demoted.
 */
async function ensureTeachers() {
  const list = (v) => (v || '').split(',').map((s) => s.trim());
  const emails = list(config.teacherEmail).map((e) => e.toLowerCase()).filter(Boolean);
  const passwords = list(config.teacherPassword);
  const rooms = list(config.teacherClassroom);
  const admins = list(config.adminEmail).map((e) => e.toLowerCase());
  for (const [i, email] of emails.entries()) {
    if (admins.includes(email)) {
      console.warn(`${email} is in both ADMIN_EMAIL and TEACHER_EMAIL; it stays an admin.`);
      continue;
    }
    const classroom = rooms[i] || undefined;
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) {
        console.warn(`${email} is the only admin, so it was not made a teacher. Add another admin first.`);
        continue;
      }
      let changed = false;
      if (existing.role !== 'teacher') {
        existing.role = 'teacher';
        existing.tokenVersion = (existing.tokenVersion || 0) + 1;
        changed = true;
      }
      if (classroom && existing.classroom !== classroom) {
        existing.classroom = classroom;
        changed = true;
      }
      if (changed) {
        await existing.save();
        console.log(`${email} is now a teacher${classroom ? ` (${classroom})` : ''}.`);
      }
      continue;
    }
    const password = passwords[i] || '';
    if (!password) {
      console.warn(`No account for ${email} yet. Give it a password in TEACHER_PASSWORD and restart to create it.`);
      continue;
    }
    if (password.length < 8 || !/[a-z]/i.test(password) || !/[0-9]/.test(password)) {
      throw new Error(`TEACHER_PASSWORD for ${email} must be at least 8 characters with a letter and a number`);
    }
    await User.create({ name: 'Teacher', email, passwordHash: await User.hashPassword(password), role: 'teacher', classroom });
    console.log(`Created the teacher account for ${email}${classroom ? ` (${classroom})` : ''}.`);
  }
}

/** Development only: a couple of announcements so the dashboards are not empty. No accounts. */
async function seedDemo() {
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
  await removeDemoAccounts();
  await ensureAdmin();
  await ensureTeachers();
  if (!config.isProd && config.seedDemo) await seedDemo();
  return kind;
}

async function stop() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

module.exports = { start, stop, seedDemo, removeDemoAccounts, ensureAdmin, ensureTeachers, DEMO_USERS };
