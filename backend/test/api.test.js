const { test, before, after, beforeEach, describe } = require('node:test');
const assert = require('node:assert/strict');
const { app, request, startDb, stopDb, resetDb, makeUser, loginAs, PASSWORD, User } = require('./helpers');
const Inquiry = require('../models/Inquiry');
const Attendance = require('../models/Attendance');
const { isEncrypted } = require('../lib/fieldCrypto');

before(startDb);
after(stopDb);
beforeEach(resetDb);

describe('sessions', () => {
  test('login sets an httpOnly cookie and never returns the token in the body', async () => {
    const user = await makeUser();
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    assert.equal(res.status, 200);
    assert.equal(res.body.token, undefined);
    assert.equal(res.body.user.passwordHash, undefined);
    const cookie = res.headers['set-cookie'][0];
    assert.match(cookie, /hll_session=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
  });

  test('wrong password and unknown email give the same answer', async () => {
    const user = await makeUser();
    const wrong = await request(app).post('/api/auth/login').send({ email: user.email, password: 'nope-nope-1' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'nope-nope-1' });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.deepEqual(wrong.body, unknown.body);
  });

  test('five wrong passwords lock the account, even for the right password', async () => {
    const user = await makeUser();
    for (let i = 0; i < 5; i += 1) {
      await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong-pass-1' });
    }
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    assert.equal(res.status, 429);
  });

  test('an object in place of the email (NoSQL injection) is rejected', async () => {
    await makeUser();
    const res = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
    assert.equal(res.status, 400);
  });

  test('logout ends the session; changing password signs out other devices', async () => {
    const user = await makeUser();
    const a = await loginAs(user);
    const b = await loginAs(user);
    assert.equal((await a.get('/api/auth/me')).status, 200);
    const changed = await a.post('/api/auth/change-password').send({ currentPassword: PASSWORD, newPassword: 'Marigold2027yy' });
    assert.equal(changed.status, 200);
    assert.equal((await b.get('/api/auth/me')).status, 401, 'the other device is signed out');
    assert.equal((await a.get('/api/auth/me')).status, 200, 'this device stays signed in');
    await a.post('/api/auth/logout');
    assert.equal((await a.get('/api/auth/me')).status, 401);
  });

  test('a forged or unsigned token is refused', async () => {
    const jwt = require('jsonwebtoken');
    const user = await makeUser({ role: 'admin' });
    const forged = jwt.sign({ sub: user._id.toString(), role: 'admin', tv: 0 }, 'dev-secret-change-me');
    const none = jwt.sign({ sub: user._id.toString(), role: 'admin', tv: 0 }, '', { algorithm: 'none' });
    for (const token of [forged, none]) {
      const res = await request(app).get('/api/users').set('Authorization', `Bearer ${token}`);
      assert.equal(res.status, 401);
    }
  });
});

describe('sign-up', () => {
  test('nobody can register themselves as a teacher or admin', async () => {
    for (const role of ['teacher', 'admin']) {
      const res = await request(app).post('/api/auth/register')
        .send({ name: 'Mallory', email: `${role}@evil.example`, password: PASSWORD, role });
      assert.equal(res.status, 201);
      assert.equal(res.body.user.role, 'parent');
    }
  });

  test('weak passwords are refused', async () => {
    for (const password of ['short1', 'allletterslong', '12345678901']) {
      const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'a@example.com', password });
      assert.equal(res.status, 400, password);
    }
  });
});

describe('who can see what', () => {
  test('a parent cannot read another child\'s attendance by passing studentId', async () => {
    const mine = await makeUser({ classroom: 'Nursery A' });
    const other = await makeUser({ classroom: 'Nursery A' });
    await Attendance.create({ studentId: other._id, date: '2026-01-05', status: 'absent', classroom: 'Nursery A' });
    const agent = await loginAs(mine);
    const res = await agent.get(`/api/attendance?studentId=${other._id}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
  });

  test('announcements reach the right audience', async () => {
    const Announcement = require('../models/Announcement');
    await Announcement.create([
      { title: 'Everyone', body: 'x', audience: 'all' },
      { title: 'Parents', body: 'x', audience: 'parents' },
      { title: 'Staff', body: 'x', audience: 'teachers' },
    ]);
    const titles = async (agent) => (await agent.get('/api/announcements')).body.map((a) => a.title).sort();
    assert.deepEqual(await titles(await loginAs(await makeUser())), ['Everyone', 'Parents']);
    assert.deepEqual(await titles(await loginAs(await makeUser({ role: 'teacher', classroom: 'Nursery A' }))), ['Everyone', 'Staff']);
    assert.deepEqual(await titles(await loginAs(await makeUser({ role: 'admin' }))), ['Everyone', 'Parents', 'Staff']);
  });

  test('a teacher reads reports only for their own classroom', async () => {
    const Report = require('../models/Report');
    const inClass = await makeUser({ classroom: 'Nursery A' });
    const elsewhere = await makeUser({ classroom: 'LKG B' });
    await Report.create([{ studentId: inClass._id, term: 'Term 1', skills: { reading: 4 } }, { studentId: elsewhere._id, term: 'Term 1' }]);
    const teacher = await loginAs(await makeUser({ role: 'teacher', classroom: 'Nursery A' }));
    const all = await teacher.get('/api/reports');
    assert.equal(all.body.length, 1);
    assert.equal(all.body[0].skills.reading, 4);
    assert.equal((await teacher.get(`/api/reports?studentId=${elsewhere._id}`)).body.length, 0);
    const parent = await loginAs(elsewhere);
    assert.equal((await parent.get(`/api/reports?studentId=${inClass._id}`)).body.length, 1, 'a parent only ever gets their own');
    assert.equal((await parent.get(`/api/reports?studentId=${inClass._id}`)).body[0].studentId, elsewhere._id.toString());
  });

  test('admin-only lists are closed to parents, teachers and anonymous visitors', async () => {
    const parent = await loginAs(await makeUser());
    const teacher = await loginAs(await makeUser({ role: 'teacher', classroom: 'Nursery A' }));
    for (const path of ['/api/inquiries', '/api/visits']) {
      assert.equal((await request(app).get(path)).status, 401);
      assert.equal((await parent.get(path)).status, 403);
      assert.equal((await teacher.get(path)).status, 403);
    }
    assert.equal((await parent.get('/api/users')).status, 403);
  });

  test('a teacher sees only their own classroom, without emails or phones', async () => {
    await makeUser({ name: 'In class', classroom: 'Nursery A', childName: 'Aarav', phone: '9876543210' });
    await makeUser({ name: 'Other class', classroom: 'LKG B' });
    const teacher = await loginAs(await makeUser({ role: 'teacher', classroom: 'Nursery A' }));
    const res = await teacher.get('/api/users');
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].childName, 'Aarav');
    assert.equal(res.body[0].email, undefined);
    assert.equal(res.body[0].phone, undefined);
  });

  test('a teacher cannot mark attendance for a child in another classroom', async () => {
    const child = await makeUser({ classroom: 'LKG B' });
    const teacher = await loginAs(await makeUser({ role: 'teacher', classroom: 'Nursery A' }));
    const res = await teacher.post('/api/attendance').send({ studentId: child._id.toString(), date: '2026-01-05', status: 'present' });
    assert.equal(res.status, 403);
  });

  test('the last admin cannot be demoted or deleted; role change ends that user\'s session', async () => {
    const adminUser = await makeUser({ role: 'admin' });
    const admin = await loginAs(adminUser);
    assert.equal((await admin.patch(`/api/users/${adminUser._id}/role`).send({ role: 'parent' })).status, 409);
    assert.equal((await admin.delete(`/api/users/${adminUser._id}`)).status, 409);
    const parentUser = await makeUser();
    const parent = await loginAs(parentUser);
    assert.equal((await admin.patch(`/api/users/${parentUser._id}/role`).send({ role: 'teacher' })).status, 200);
    assert.equal((await parent.get('/api/auth/me')).status, 401);
  });
});

describe('public forms', () => {
  const enquiry = { name: 'Priya', phone: '9876543210', email: 'priya@example.com', message: 'Hello', childName: 'Anu', childAge: 3.5 };

  test('an enquiry is saved with contact details encrypted, and an admin reads them back', async () => {
    const res = await request(app).post('/api/inquiries').send(enquiry);
    assert.equal(res.status, 201);
    const raw = await Inquiry.collection.findOne({});
    for (const field of ['phone', 'email', 'message', 'childName']) {
      assert.ok(isEncrypted(raw[field]), `${field} is encrypted in the database`);
      assert.ok(!JSON.stringify(raw).includes('9876543210'));
    }
    const admin = await loginAs(await makeUser({ role: 'admin' }));
    const list = await admin.get('/api/inquiries');
    assert.equal(list.body[0].phone, '9876543210');
    assert.equal(list.body[0].childName, 'Anu');
  });

  test('bad input is refused and unknown fields are dropped', async () => {
    assert.equal((await request(app).post('/api/inquiries').send({ ...enquiry, phone: 'call me' })).status, 400);
    assert.equal((await request(app).post('/api/inquiries').send({ ...enquiry, message: 'x'.repeat(5000) })).status, 400);
    assert.equal((await request(app).post('/api/inquiries').send({ ...enquiry, name: { $gt: '' } })).status, 400);
    await request(app).post('/api/inquiries').send({ ...enquiry, role: 'admin', _id: 'abc' });
    assert.equal((await Inquiry.collection.findOne({})).role, undefined);
  });

  test('a bot that fills the hidden field gets a normal reply but nothing is stored', async () => {
    const res = await request(app).post('/api/inquiries').send({ ...enquiry, website: 'http://spam.example' });
    assert.equal(res.status, 201);
    assert.equal(await Inquiry.countDocuments(), 0);
  });

  test('a cross-site POST from another origin is blocked', async () => {
    const evil = await request(app).post('/api/inquiries').set('Origin', 'https://evil.example').send(enquiry);
    assert.equal(evil.status, 403);
    const ours = await request(app).post('/api/inquiries').set('Origin', 'https://school.example').send(enquiry);
    assert.equal(ours.status, 201);
    assert.equal(ours.headers['access-control-allow-origin'], 'https://school.example');
  });
});

describe('hardening', () => {
  test('security headers are present and Express is not advertised', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.headers['x-powered-by'], undefined);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.match(res.headers['content-security-policy'], /default-src 'none'/);
    assert.equal(res.headers['cache-control'], 'no-store');
  });

  test('server errors do not leak internals; unknown routes are 404 JSON', async () => {
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{not json');
    assert.equal(bad.status, 400);
    const missing = await request(app).get('/api/nope');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.message, 'Not found');
  });

  test('production refuses to start without real secrets', () => {
    const { spawnSync } = require('node:child_process');
    const run = (env) => spawnSync(process.execPath, ['-e', "require('./config')"], {
      cwd: require('node:path').join(__dirname, '..'),
      env: { PATH: process.env.PATH, NODE_ENV: 'production', DOTENV_CONFIG_PATH: 'none', ...env },
      encoding: 'utf8',
    });
    assert.notEqual(run({}).status, 0);
    assert.notEqual(run({ MONGO_URI: 'mongodb://x/y', JWT_SECRET: 'dev-secret-change-me', DATA_ENCRYPTION_KEY: 'a'.repeat(64), CLIENT_ORIGIN: 'https://a.example' }).status, 0);
    assert.notEqual(run({ MONGO_URI: 'mongodb://x/y', JWT_SECRET: 'k'.repeat(40), DATA_ENCRYPTION_KEY: 'a'.repeat(64), CLIENT_ORIGIN: '*' }).status, 0);
    assert.equal(run({ MONGO_URI: 'mongodb://x/y', JWT_SECRET: 'k'.repeat(40), DATA_ENCRYPTION_KEY: 'a'.repeat(64), CLIENT_ORIGIN: 'https://a.example' }).status, 0);
  });

  test('sample accounts with their published passwords are removed at start-up', async () => {
    const db = require('../db');
    // Accounts an older version would have created
    for (const { password, ...fields } of db.DEMO_USERS) {
      await User.create({ ...fields, passwordHash: await User.hashPassword(password) });
    }
    await db.seedDemo();
    assert.equal(await User.countDocuments({ email: /@hll\.com$/ }), 3, 'seedDemo creates no accounts');
    const changed = await User.findOne({ email: 'teacher@hll.com' });
    changed.passwordHash = await User.hashPassword('A-new-private-password-1');
    await changed.save();
    await db.removeDemoAccounts();
    const left = await User.find({ email: /@hll\.com$/ });
    assert.deepEqual(left.map((u) => u.email), ['teacher@hll.com']);
  });

  test('ADMIN_EMAIL becomes the admin login', async () => {
    const db = require('../db');
    const config = require('../config');
    const saved = { email: config.adminEmail, password: config.adminPassword };
    try {
      config.adminEmail = 'head.office@example.com';
      config.adminPassword = 'short';
      await assert.rejects(db.ensureAdmin(), /at least 8 characters/);
      config.adminPassword = 'A-long-admin-password-1';
      await db.ensureAdmin();
      const admin = await User.findOne({ email: 'head.office@example.com' });
      assert.equal(admin.role, 'admin');
      assert.ok(await admin.verifyPassword('A-long-admin-password-1'));
      // Running again keeps the account and its password as they are
      config.adminPassword = 'A-different-password-2';
      await db.ensureAdmin();
      assert.equal(await User.countDocuments({ email: 'head.office@example.com' }), 1);
      assert.ok(await (await User.findOne({ email: 'head.office@example.com' })).verifyPassword('A-long-admin-password-1'));
    } finally {
      config.adminEmail = saved.email;
      config.adminPassword = saved.password;
    }
  });
});

describe('principal activity page', () => {
  test('logs what teachers do, and only what teachers do', async () => {
    const child = await makeUser({ name: 'Ravi', childName: 'Aarav', classroom: 'Nursery A' });
    const t = await makeUser({ name: 'Ms Priya', role: 'teacher', classroom: 'Nursery A' });
    await makeUser({ name: 'Mr Idle', role: 'teacher', classroom: 'LKG B' });
    const teacher = await loginAs(t);
    await teacher.post('/api/attendance').send({ studentId: String(child._id), date: '2026-12-08', status: 'late' }).expect(201);
    await teacher.post('/api/reports').send({ studentId: String(child._id), term: 'Term 2' }).expect(201);
    await teacher.post('/api/announcements').send({ title: 'Sports day', body: 'Wear whites' }).expect(201);
    await loginAs(child); // parents are not tracked
    const admin = await loginAs(await makeUser({ role: 'admin' }));

    const { body } = await admin.get('/api/activity?days=7').expect(200);
    const priya = body.teachers.find((x) => x.name === 'Ms Priya');
    assert.deepEqual(priya.counts, { login: 1, attendance: 1, report: 1, announcement: 1, diary: 0 });
    assert.equal(priya.activeDays, 1);
    assert.ok(priya.lastLoginAt && priya.lastActiveAt);
    const idle = body.teachers.find((x) => x.name === 'Mr Idle');
    assert.equal(idle.activeDays, 0, 'teachers who did nothing are still listed');
    assert.equal(body.feed.length, 4);
    const att = body.feed.find((e) => e.action === 'attendance');
    assert.equal(att.student, 'Aarav');
    assert.equal(att.teacher.name, 'Ms Priya');
    assert.match(att.detail, /late on 2026-12-08/);
    assert.equal(body.daily.length, 8);
    assert.equal(body.daily.reduce((n, d) => n + d.login + d.attendance + d.report + d.announcement, 0), 4);

    const filtered = await admin.get(`/api/activity?teacherId=${idle.id}`).expect(200);
    assert.equal(filtered.body.feed.length, 0);
  });

  test('only admins can read the activity log', async () => {
    const teacher = await loginAs(await makeUser({ role: 'teacher', classroom: 'Nursery A' }));
    const parent = await loginAs(await makeUser());
    await teacher.get('/api/activity').expect(403);
    await parent.get('/api/activity').expect(403);
    await request(app).get('/api/activity').expect(401);
    const admin = await loginAs(await makeUser({ role: 'admin' }));
    await admin.get('/api/activity?days=0').expect(400);
  });

  test('several admins can be set up at once, each with their own password', async () => {
    const db = require('../db');
    const config = require('../config');
    const saved = { email: config.adminEmail, password: config.adminPassword };
    try {
      config.adminEmail = 'one@example.com, two@example.com';
      config.adminPassword = 'First-admin-pass-1,Second-admin-pass-2';
      await db.ensureAdmin();
      const one = await User.findOne({ email: 'one@example.com' });
      const two = await User.findOne({ email: 'two@example.com' });
      assert.equal(one.role, 'admin');
      assert.equal(two.role, 'admin');
      assert.ok(await one.verifyPassword('First-admin-pass-1'));
      assert.ok(await two.verifyPassword('Second-admin-pass-2'));
    } finally {
      config.adminEmail = saved.email;
      config.adminPassword = saved.password;
    }
  });
});

describe('teacher accounts from the environment', () => {
  test('TEACHER_EMAIL creates teachers and moves an existing admin to teacher', async () => {
    const db = require('../db');
    const config = require('../config');
    const saved = { ...config };
    try {
      await makeUser({ role: 'admin', email: 'stays.admin@example.com' });
      const former = await makeUser({ role: 'admin', email: 'was.admin@example.com' });
      const oldSession = await loginAs(former);
      config.adminEmail = 'stays.admin@example.com';
      config.adminPassword = '';
      config.teacherEmail = 'was.admin@example.com,new.teacher@example.com';
      config.teacherPassword = ',Crayons2026';
      config.teacherClassroom = 'Playgroup,Nursery';
      await db.ensureTeachers();

      const moved = await User.findOne({ email: 'was.admin@example.com' });
      assert.equal(moved.role, 'teacher');
      assert.equal(moved.classroom, 'Playgroup');
      assert.ok(await moved.verifyPassword(PASSWORD), 'keeps its own password');
      await oldSession.get('/api/users').expect(401); // the old admin session no longer works

      const created = await User.findOne({ email: 'new.teacher@example.com' });
      assert.equal(created.role, 'teacher');
      assert.equal(created.classroom, 'Nursery');
      assert.ok(await created.verifyPassword('Crayons2026'));
    } finally {
      Object.assign(config, saved);
    }
  });

  test('the only admin is never turned into a teacher', async () => {
    const db = require('../db');
    const config = require('../config');
    const saved = { ...config };
    try {
      await makeUser({ role: 'admin', email: 'only.admin@example.com' });
      config.adminEmail = '';
      config.teacherEmail = 'only.admin@example.com';
      config.teacherClassroom = 'Playgroup';
      await db.ensureTeachers();
      assert.equal((await User.findOne({ email: 'only.admin@example.com' })).role, 'admin');
    } finally {
      Object.assign(config, saved);
    }
  });
});
