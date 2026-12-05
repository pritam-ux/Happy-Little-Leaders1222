process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-1234';
process.env.DATA_ENCRYPTION_KEY = 'a'.repeat(64);
process.env.CLIENT_ORIGIN = 'https://school.example';

const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mem;
async function startDb() {
  mem = await MongoMemoryServer.create();
  await mongoose.connect(mem.getUri());
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}
async function stopDb() {
  await mongoose.disconnect();
  await mem.stop();
}
async function resetDb() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

const app = require('../app');
const User = require('../models/User');

const PASSWORD = 'Sunflower2026x';
async function makeUser(fields = {}) {
  return User.create({
    name: 'Test User',
    email: `u${Math.random().toString(36).slice(2)}@example.com`,
    passwordHash: await User.hashPassword(fields.password || PASSWORD),
    role: 'parent',
    ...fields,
    password: undefined,
  });
}
/** A supertest agent that is logged in as the given user (keeps the session cookie). */
async function loginAs(user, password = PASSWORD) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email: user.email, password });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

module.exports = { app, request, startDb, stopDb, resetDb, makeUser, loginAs, PASSWORD, User };
