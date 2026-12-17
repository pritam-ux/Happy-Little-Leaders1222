// Talks to the school API. The session lives in an httpOnly cookie set by the
// server, so page scripts never hold a login token (nothing for an injected
// script to steal). Same-origin by default: /api is forwarded to the API by
// the dev server locally and by the host (Vercel/Netlify rewrite) in production.
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

// Demo mode shows sample data without a server. It is a build-time switch
// (VITE_DEMO_MODE=true) and is OFF unless set, so a production build can never
// fall into it by accident.
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
const DEMO_FLAG = 'hll_demo_session';

const STORE_INQUIRIES = 'hll_demo_inquiries';
const STORE_VISITS = 'hll_demo_visits';
const STORE_INQUIRIES_DEL = 'hll_demo_inquiries_deleted';
const STORE_VISITS_DEL = 'hll_demo_visits_deleted';

export function isDemoSession() {
  try { return DEMO_MODE && localStorage.getItem(DEMO_FLAG) === '1'; } catch { return false; }
}
export function setDemoSession(on) {
  try { on ? localStorage.setItem(DEMO_FLAG, '1') : localStorage.removeItem(DEMO_FLAG); } catch {}
}

function today(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function readStore(key) {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
}
function writeStore(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function appendStore(key, item) {
  const list = readStore(key);
  const entry = { _id: `live-${Date.now()}-${Math.floor(Math.random() * 1000)}`, createdAt: new Date().toISOString(), ...item };
  list.unshift(entry);
  writeStore(key, list);
  return entry;
}

const demoData = {
  '/attendance': () => [
    { _id: 'a1', date: today(-1), status: 'present', classroom: 'Nursery A' },
    { _id: 'a2', date: today(-2), status: 'present', classroom: 'Nursery A' },
    { _id: 'a3', date: today(-3), status: 'late', classroom: 'Nursery A' },
    { _id: 'a4', date: today(-4), status: 'present', classroom: 'Nursery A' },
    { _id: 'a5', date: today(-5), status: 'absent', classroom: 'Nursery A' },
    { _id: 'a6', date: today(-6), status: 'present', classroom: 'Nursery A' },
    { _id: 'a7', date: today(-7), status: 'present', classroom: 'Nursery A' },
  ],
  '/announcements': () => [
    { _id: 'n1', title: 'Welcome to the new term!', body: "Classes resume on Monday. Please pack your child's water bottle.", audience: 'all', createdAt: new Date().toISOString() },
    { _id: 'n2', title: 'Annual Day Practice', body: 'Practice sessions begin next week for our annual day performance.', audience: 'parents', createdAt: new Date(Date.now() - 86400000).toISOString() },
    { _id: 'n3', title: 'Parent–Teacher Meet', body: 'Schedule will be shared by the end of this week.', audience: 'all', createdAt: new Date(Date.now() - 172800000).toISOString() },
  ],
  '/reports': () => [
    { _id: 'r1', term: 'Term 1', summary: 'Aarav has shown great progress in vocabulary and storytelling.', skills: { reading: 4, writing: 3, math: 4, art: 5, social: 5 } },
    { _id: 'r2', term: 'Term 2', summary: 'Excellent confidence in show-and-tell. Number sense is improving.', skills: { reading: 4, writing: 4, math: 4, art: 5, social: 5 } },
  ],
  '/users': () => [
    { id: 'demo-admin', name: 'Admin User', email: 'admin@hll.com', role: 'admin', createdAt: new Date().toISOString() },
    { id: 'demo-teacher', name: 'Teacher Priya', email: 'teacher@hll.com', role: 'teacher', classroom: 'Nursery A', createdAt: new Date().toISOString() },
    { id: 'demo-parent-1', name: 'Parent Ravi', email: 'parent@hll.com', role: 'parent', childName: 'Aarav', createdAt: new Date().toISOString() },
    { id: 'demo-parent-2', name: 'Sneha R.', email: 'sneha@example.com', role: 'parent', childName: 'Diya', createdAt: new Date().toISOString() },
    { id: 'demo-parent-3', name: 'Arjun K.', email: 'arjun@example.com', role: 'parent', childName: 'Vivaan', createdAt: new Date().toISOString() },
  ],
  '/inquiries': () => {
    const dead = new Set(readStore(STORE_INQUIRIES_DEL));
    return [
      ...readStore(STORE_INQUIRIES).filter((x) => !dead.has(x._id)),
      { _id: 'i1', name: 'Priya M.', phone: '9876543210', message: 'Interested in Nursery for my 3-year-old.', program: 'Nursery', childAge: '3', source: 'admissions', campus: 'Chintalkunta', createdAt: new Date(Date.now() - 86400000).toISOString() },
      { _id: 'i2', name: 'Ramesh G.', phone: '9123456780', message: 'Need daycare details for working parents.', program: 'Daycare', childAge: '2.5', source: 'contact', campus: 'Vanasthalipuram', createdAt: new Date(Date.now() - 172800000).toISOString() },
    ].filter((x) => !dead.has(x._id));
  },
  '/visits': () => {
    const dead = new Set(readStore(STORE_VISITS_DEL));
    return [
      ...readStore(STORE_VISITS).filter((x) => !dead.has(x._id)),
      { _id: 'v1', name: 'Lakshmi V.', phone: '9988776655', preferredDate: today(2), branch: 'Chintalkunta', notes: 'Visiting with my husband.', createdAt: new Date(Date.now() - 86400000).toISOString() },
      { _id: 'v2', name: 'Rohit S.', phone: '9001122334', preferredDate: today(5), branch: 'Vanasthalipuram', notes: 'Daycare tour please.', createdAt: new Date(Date.now() - 259200000).toISOString() },
    ].filter((x) => !dead.has(x._id));
  },
};

function markDeleted(storeKey, deletedKey, id) {
  const stored = readStore(storeKey);
  if (stored.some((x) => x._id === id)) {
    writeStore(storeKey, stored.filter((x) => x._id !== id));
  } else {
    const dead = readStore(deletedKey);
    if (!dead.includes(id)) {
      dead.push(id);
      writeStore(deletedKey, dead);
    }
  }
}

function mockResponse(path, method, body) {
  if (method === 'POST' && path === '/inquiries') {
    const entry = appendStore(STORE_INQUIRIES, body || {});
    return { ok: true, id: entry._id };
  }
  if (method === 'POST' && path === '/visits') {
    const entry = appendStore(STORE_VISITS, body || {});
    return { ok: true, id: entry._id };
  }
  if (method === 'POST' && (path === '/newsletter' || path === '/attendance' || path === '/announcements' || path === '/reports')) {
    return { ok: true, id: `demo-${Date.now()}`, ...body };
  }

  const inqDel = path.match(/^\/inquiries\/(.+)$/);
  if (method === 'DELETE' && inqDel) {
    markDeleted(STORE_INQUIRIES, STORE_INQUIRIES_DEL, inqDel[1]);
    return { ok: true };
  }
  const visDel = path.match(/^\/visits\/(.+)$/);
  if (method === 'DELETE' && visDel) {
    markDeleted(STORE_VISITS, STORE_VISITS_DEL, visDel[1]);
    return { ok: true };
  }

  if (method === 'PATCH' || method === 'DELETE') return { ok: true };
  const provider = demoData[path];
  return provider ? provider() : null;
}

async function tryFetch(path, opts) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, opts);
  } catch {
    const err = new Error("We couldn't reach the school's server. Check your connection and try again.");
    err.network = true;
    throw err;
  }
  // A real API reply is always JSON. Anything else (a web page from a
  // misrouted /api, a proxy error page) means the request never reached the
  // API, and must not be mistaken for success.
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};
  if (!isJson) {
    const err = new Error("We couldn't reach the school's server. Please call us, or try again in a few minutes.");
    err.status = res.status;
    err.network = true;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    // Gateway errors (and the dev proxy's bare 500 when no API is running) mean "no server", not "bad request"
    err.network = [502, 503, 504].includes(res.status) || (DEMO_MODE && res.status === 500 && !data.message);
    err.field = data.field;
    throw err;
  }
  return data;
}

// `auth` is kept for readability at call sites; the cookie is sent either way.
export async function api(path, { method = 'GET', body, auth = false, headers = {} } = {}) {
  if (auth && isDemoSession()) {
    const data = mockResponse(path, method, body);
    if (data !== null) return data;
  }

  const opts = { method, credentials: 'include', headers: { ...headers } };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }

  try {
    return await tryFetch(path, opts);
  } catch (err) {
    // Demo builds only: with no server running, keep the public forms working
    // against sample storage. A real build always shows the error instead, so
    // an enquiry can never look sent when it was not.
    const isPublicForm = method === 'POST' && (path === '/inquiries' || path === '/visits' || path === '/newsletter');
    if (DEMO_MODE && err.network && isPublicForm) {
      const fallback = mockResponse(path, method, body);
      if (fallback !== null) return fallback;
    }
    throw err;
  }
}

/** Full address of something the API serves, such as a photo (`/photos/<id>/image`). */
export function apiUrl(path) {
  return `${BASE}${path}`;
}

/**
 * Upload one file as the request body (photos). `query` becomes the query
 * string. Errors come back the same way as api().
 */
export async function uploadFile(path, file, query = {}) {
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== '')).toString();
  return tryFetch(`${path}${qs ? `?${qs}` : ''}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
}
