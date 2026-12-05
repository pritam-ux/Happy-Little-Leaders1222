import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, DEMO_MODE, isDemoSession, setDemoSession } from '../api.js';

const AuthContext = createContext(null);

// Only the profile (name, role, child) is remembered in the browser so the
// page can draw instantly; it is not proof of login. The real session is an
// httpOnly cookie the server checks on every request.
const PROFILE_KEY = 'hll_user';

function readProfile() {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch { return null; }
}
function writeProfile(user) {
  try {
    if (user) localStorage.setItem(PROFILE_KEY, JSON.stringify(user));
    else localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem('hll_token'); // left over from older builds that kept the token here
  } catch {}
}

// ---- Demo mode (VITE_DEMO_MODE=true builds only): sample accounts, no server ----
const ROLE_DEFAULTS = {
  admin: { name: 'Admin User' },
  teacher: { name: 'Teacher Priya', classroom: 'Nursery A' },
  parent: { name: 'Parent Ravi', classroom: 'Nursery A', childName: 'Aarav' },
};

function buildDemoUser(email, password) {
  const p = (password || '').toLowerCase();
  const role = ['admin', 'teacher', 'parent'].find((r) => p.includes(r));
  if (!role) return null;
  const defaults = ROLE_DEFAULTS[role];
  const localPart = (email || '').split('@')[0];
  const niceName = localPart.replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || defaults.name;
  return { id: `demo-${role}-${Date.now()}`, email, role, ...defaults, name: niceName, demo: true };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = readProfile();
    // A saved demo profile is only honoured by a demo build
    return saved && saved.demo && !isDemoSession() ? null : saved;
  });
  const [loading, setLoading] = useState(false);

  const remember = useCallback((u, demo = false) => {
    setDemoSession(demo);
    writeProfile(u);
    setUser(u);
  }, []);

  // On load, ask the server who we are. A saved profile with no valid session
  // (expired, signed out elsewhere, password changed) is cleared.
  useEffect(() => {
    if (isDemoSession()) return;
    let cancelled = false;
    api('/auth/me', { auth: true })
      .then((data) => { if (!cancelled) remember(data.user); })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) remember(null);
        else if (err.network && !DEMO_MODE) remember(null); // cannot confirm the session, so do not show an account
      });
    return () => { cancelled = true; };
  }, [remember]);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    try {
      try {
        const data = await api('/auth/login', { method: 'POST', body: { email, password } });
        remember(data.user);
        return data.user;
      } catch (err) {
        // Sample logins exist only in demo builds, and only when no server answered
        if (DEMO_MODE && err.network) {
          const demo = buildDemoUser(email, password);
          if (demo) {
            remember(demo, true);
            return demo;
          }
          throw new Error('Demo mode: use a password containing "admin", "teacher" or "parent".');
        }
        throw err;
      }
    } finally {
      setLoading(false);
    }
  }, [remember]);

  const register = useCallback(async (payload) => {
    setLoading(true);
    try {
      try {
        const { name, email, password, childName } = payload;
        const data = await api('/auth/register', { method: 'POST', body: { name, email, password, childName } });
        remember(data.user);
        return data.user;
      } catch (err) {
        if (DEMO_MODE && err.network) {
          const u = { id: `demo-${Date.now()}`, name: payload.name, email: payload.email, role: 'parent', childName: payload.childName, demo: true };
          remember(u, true);
          return u;
        }
        throw err;
      }
    } finally {
      setLoading(false);
    }
  }, [remember]);

  const logout = useCallback(() => {
    if (!isDemoSession()) api('/auth/logout', { method: 'POST' }).catch(() => {});
    remember(null);
  }, [remember]);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
