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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    // There are no sample logins any more: forget any sample session left in this browser
    setDemoSession(false);
    const saved = readProfile();
    return saved && saved.demo ? null : saved;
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
      const data = await api('/auth/login', { method: 'POST', body: { email, password } });
      remember(data.user);
      return data.user;
    } finally {
      setLoading(false);
    }
  }, [remember]);

  const register = useCallback(async (payload) => {
    setLoading(true);
    try {
      const { name, email, password, childName } = payload;
      const data = await api('/auth/register', { method: 'POST', body: { name, email, password, childName } });
      remember(data.user);
      return data.user;
    } finally {
      setLoading(false);
    }
  }, [remember]);

  const logout = useCallback(() => {
    if (!isDemoSession()) api('/auth/logout', { method: 'POST' }).catch(() => {});
    remember(null);
  }, [remember]);

  // For flows where the server has already signed the user in (e.g. a password
  // reset): just remember who they are.
  const acceptSession = useCallback((u) => remember(u), [remember]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, acceptSession }),
    [user, loading, login, register, logout, acceptSession]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
