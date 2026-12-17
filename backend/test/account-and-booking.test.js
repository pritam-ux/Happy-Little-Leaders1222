// Forgot password (email code), the saved admissions checklist, and visit
// slots kept in the database instead of the visitor's browser.
const { test, before, after, beforeEach, describe } = require('node:test');
const assert = require('node:assert/strict');
const { app, request, startDb, stopDb, resetDb, makeUser, loginAs, PASSWORD } = require('./helpers');
const { sent } = require('../lib/mailer');
const PasswordReset = require('../models/PasswordReset');
const Visit = require('../models/Visit');

before(startDb);
after(stopDb);
beforeEach(async () => {
  await resetDb();
  sent.length = 0;
});

const NEW_PASSWORD = 'Marigold2027yy';
const codeIn = (mail) => mail.text.match(/\b(\d{6})\b/)[1];
const wrongCode = (code) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');

async function askForCode(email) {
  const res = await request(app).post('/api/auth/forgot-password').send({ email });
  assert.equal(res.status, 200);
  return res;
}

describe('forgot password', () => {
  test('emails a code, which resets the password and signs the user in', async () => {
    const user = await makeUser({ name: 'Ravi Kumar' });
    await askForCode(user.email);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, user.email);
    const code = codeIn(sent[0]);

    const stored = await PasswordReset.findOne({ user: user._id });
    assert.ok(stored);
    assert.ok(!JSON.stringify(stored).includes(code), 'only a hash of the code is stored');

    assert.equal((await request(app).post('/api/auth/verify-reset-code').send({ email: user.email, code })).status, 200);

    const agent = request.agent(app);
    const reset = await agent.post('/api/auth/reset-password').send({ email: user.email, code, newPassword: NEW_PASSWORD });
    assert.equal(reset.status, 200);
    assert.equal(reset.body.user.email, user.email);
    assert.equal((await agent.get('/api/auth/me')).status, 200, 'signed in after the reset');

    assert.equal((await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD })).status, 401);
    assert.equal((await request(app).post('/api/auth/login').send({ email: user.email, password: NEW_PASSWORD })).status, 200);
    assert.ok(sent.some((m) => m.to === user.email && /password was changed/i.test(m.subject)), 'owner is told it changed');
  });

  test('gives the same answer for unknown emails, and sends nothing', async () => {
    const user = await makeUser();
    const known = await askForCode(user.email);
    const unknown = await askForCode('nobody@example.com');
    assert.deepEqual(unknown.body, known.body);
    assert.equal(sent.length, 1);
  });

  test('a code works only once', async () => {
    const user = await makeUser();
    await askForCode(user.email);
    const code = codeIn(sent[0]);
    assert.equal((await request(app).post('/api/auth/reset-password').send({ email: user.email, code, newPassword: NEW_PASSWORD })).status, 200);
    const again = await request(app).post('/api/auth/reset-password').send({ email: user.email, code, newPassword: 'Another2028zz' });
    assert.equal(again.status, 400);
  });

  test('too many wrong guesses throw the code away', async () => {
    const user = await makeUser();
    await askForCode(user.email);
    const code = codeIn(sent[0]);
    for (let i = 0; i < PasswordReset.MAX_ATTEMPTS; i++) {
      const res = await request(app).post('/api/auth/verify-reset-code').send({ email: user.email, code: wrongCode(code) });
      assert.equal(res.status, 400);
    }
    const right = await request(app).post('/api/auth/reset-password').send({ email: user.email, code, newPassword: NEW_PASSWORD });
    assert.equal(right.status, 400, 'even the right code is refused now');
  });

  test('an expired code is refused', async () => {
    const user = await makeUser();
    await askForCode(user.email);
    const code = codeIn(sent[0]);
    await PasswordReset.updateOne({ user: user._id }, { expiresAt: new Date(Date.now() - 1000) });
    const res = await request(app).post('/api/auth/reset-password').send({ email: user.email, code, newPassword: NEW_PASSWORD });
    assert.equal(res.status, 400);
  });

  test("a code can't be used on a different account", async () => {
    const victim = await makeUser();
    const attacker = await makeUser();
    await askForCode(attacker.email);
    const code = codeIn(sent[0]);
    const res = await request(app).post('/api/auth/reset-password').send({ email: victim.email, code, newPassword: NEW_PASSWORD });
    assert.equal(res.status, 400);
  });

  test('asking again within a minute does not send another email', async () => {
    const user = await makeUser();
    await askForCode(user.email);
    await askForCode(user.email);
    assert.equal(sent.length, 1);
  });

  test('a reset signs out other devices and ends a lockout', async () => {
    const user = await makeUser();
    const otherDevice = await loginAs(user);
    for (let i = 0; i < 5; i++) {
      await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong-guess-1' });
    }
    await askForCode(user.email);
    const code = codeIn(sent[0]);
    assert.equal((await request(app).post('/api/auth/reset-password').send({ email: user.email, code, newPassword: NEW_PASSWORD })).status, 200);
    assert.equal((await otherDevice.get('/api/auth/me')).status, 401, 'old sessions end');
    assert.equal((await request(app).post('/api/auth/login').send({ email: user.email, password: NEW_PASSWORD })).status, 200, 'lockout cleared');
  });

  test('the new password must still be strong enough', async () => {
    const user = await makeUser();
    await askForCode(user.email);
    const res = await request(app).post('/api/auth/reset-password').send({ email: user.email, code: codeIn(sent[0]), newPassword: 'short' });
    assert.equal(res.status, 400);
  });
});

describe('admissions checklist', () => {
  test('is saved with the account and comes back on the next visit', async () => {
    const user = await makeUser();
    const agent = await loginAs(user);
    const saved = await agent.put('/api/auth/checklist').send({ items: ['birth', 'photos', 'birth'] });
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.body.items, ['birth', 'photos']);
    const later = await loginAs(user); // a fresh browser
    assert.deepEqual((await later.get('/api/auth/me')).body.user.docChecklist, ['birth', 'photos']);
  });

  test('needs a login', async () => {
    assert.equal((await request(app).put('/api/auth/checklist').send({ items: ['birth'] })).status, 401);
  });
});

describe('visit slots', () => {
  const day = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const booking = (fields = {}) => ({
    name: 'Meena', phone: '9876543210', preferredDate: day(3), preferredTime: '10:00 AM',
    slotTime: '10:00', branch: 'Chintalkunta', ...fields,
  });

  test('a booked slot shows as taken for everyone, without personal details', async () => {
    assert.equal((await request(app).post('/api/visits').send(booking())).status, 201);
    const res = await request(app).get('/api/visits/slots');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, [{ campus: 'Chintalkunta', date: day(3), time: '10:00' }]);
    assert.ok(!JSON.stringify(res.body).includes('9876543210'));
  });

  test('the same slot cannot be booked twice', async () => {
    await Visit.init(); // make sure the unique index exists before racing it
    const [a, b] = await Promise.all([
      request(app).post('/api/visits').send(booking()),
      request(app).post('/api/visits').send(booking({ name: 'Ravi', phone: '9123456780' })),
    ]);
    assert.deepEqual([a.status, b.status].sort(), [201, 409]);
    const other = await request(app).post('/api/visits').send(booking({ branch: 'Vanasthalipuram' }));
    assert.equal(other.status, 201, 'the same time at the other campus is free');
  });

  test('cancelling a visit frees its slot', async () => {
    const admin = await loginAs(await makeUser({ role: 'admin' }));
    const made = await request(app).post('/api/visits').send(booking());
    await admin.delete(`/api/visits/${made.body.id}`);
    assert.deepEqual((await request(app).get('/api/visits/slots')).body, []);
    assert.equal((await request(app).post('/api/visits').send(booking())).status, 201);
  });

  test('past days are not listed, and visits without a slot still work', async () => {
    await Visit.create({ name: 'Old', phone: '9876543210', preferredDate: day(-2), slotTime: '09:00', branch: 'Chintalkunta' });
    assert.equal((await request(app).post('/api/visits').send(booking({ slotTime: undefined, preferredDate: 'Next week' }))).status, 201);
    assert.deepEqual((await request(app).get('/api/visits/slots')).body, []);
  });
});
