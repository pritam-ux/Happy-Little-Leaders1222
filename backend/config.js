// Every setting the API reads from the environment, checked once at startup.
// In production a missing or weak secret stops the server instead of falling
// back to a default that anyone could guess.
require('dotenv').config();

const env = process.env;
const isTest = env.NODE_ENV === 'test';
const isProd = !isTest && (env.NODE_ENV === 'production' || env.RENDER === 'true');

const problems = [];
function need(ok, message) {
  if (isProd && !ok) problems.push(message);
}

const DEV_SECRET = 'dev-only-secret-never-use-this-in-production';
const PLACEHOLDERS = ['dev-secret-change-me', 'change-me-to-a-long-random-string', DEV_SECRET];
const jwtSecret = env.JWT_SECRET || (isProd ? '' : DEV_SECRET);
need(jwtSecret.length >= 32 && !PLACEHOLDERS.includes(jwtSecret), 'JWT_SECRET must be a random string of at least 32 characters');

const mongoUri = env.MONGO_URI || '';
need(Boolean(mongoUri), 'MONGO_URI is required (the in-memory database is for development only)');

// 32-byte key for AES-256-GCM, given as 64 hex characters or base64.
function parseKey(raw) {
  if (!raw) return null;
  const buf = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
  return buf.length === 32 ? buf : null;
}
const dataKey = parseKey(env.DATA_ENCRYPTION_KEY);
if (env.DATA_ENCRYPTION_KEY && !dataKey) problems.push('DATA_ENCRYPTION_KEY must be 32 bytes (64 hex characters or base64)');
need(Boolean(dataKey), 'DATA_ENCRYPTION_KEY is required: generate one with `npm run keygen`');

const clientOrigins = (env.CLIENT_ORIGIN || '')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter((o) => o && (isProd || o !== '*'));
// The local dev and preview servers are always allowed outside production
if (!isProd && !isTest) clientOrigins.push('http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173');

// On this machine Vite moves to the next free port (5174, 5175…) when 5173 is
// taken by another project, so any localhost port is accepted in development.
// Production only ever accepts the exact CLIENT_ORIGIN list.
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/;
function isAllowedOrigin(origin) {
  const o = String(origin).replace(/\/$/, '');
  return clientOrigins.includes(o) || (!isProd && !isTest && LOCAL_ORIGIN.test(o));
}
need(clientOrigins.length > 0 && !clientOrigins.includes('*'), 'CLIENT_ORIGIN must list the site address(es), comma separated; "*" is not allowed');

if (problems.length) {
  throw new Error(`Refusing to start with unsafe configuration:\n  - ${problems.join('\n  - ')}`);
}

const trust = env.TRUST_PROXY;
module.exports = {
  isProd,
  isTest,
  port: Number(env.PORT) || 5000,
  mongoUri,
  jwtSecret,
  jwtExpiresIn: env.JWT_EXPIRES_IN || '12h',
  dataKey,
  clientOrigins,
  isAllowedOrigin,
  // Number of reverse proxies in front of the API (Render = 1; add one for a
  // Vercel/Netlify rewrite in front of it) so rate limits see the real visitor.
  trustProxy: trust === undefined ? (isProd ? 1 : false) : /^\d+$/.test(trust) ? Number(trust) : trust === 'true',
  // Only when the site and the API are on different domains with no proxy between them.
  crossSiteCookies: env.CROSS_SITE_COOKIES === 'true',
  seedDemo: !isProd && env.SEED_DEMO !== 'false',
  adminEmail: (env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: env.ADMIN_PASSWORD || '',
  // Teacher accounts kept in step with the environment (comma lists, same order)
  teacherEmail: env.TEACHER_EMAIL || '',
  teacherPassword: env.TEACHER_PASSWORD || '',
  teacherClassroom: env.TEACHER_CLASSROOM || '',
  // Outgoing email, for the principal's weekly summary. Optional: without it, nothing is emailed.
  smtp: {
    host: env.SMTP_HOST || '',
    port: Number(env.SMTP_PORT) || 465,
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    from: env.MAIL_FROM || '',
  },
  // Who gets the summary (comma list); empty = every admin account
  digestTo: (env.DIGEST_TO || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean),
  digestWeekly: env.DIGEST_WEEKLY !== 'false',
  // Google reviews for the home page, read through the Places API. Optional.
  google: {
    apiKey: env.GOOGLE_PLACES_API_KEY || '',
    // The campuses' Google place ids, comma separated. Without them the
    // listings are found by name once at startup (and logged, to pin here).
    placeIds: (env.GOOGLE_PLACE_IDS || '').split(',').map((s) => s.trim()).filter(Boolean),
    searches: (env.GOOGLE_PLACE_SEARCH ||
      'Happy Little Leaders preschool Chintalkunta Hyderabad|Happy Little Leaders preschool Vanasthalipuram Hyderabad')
      .split('|').map((s) => s.trim()).filter(Boolean),
  },
};
