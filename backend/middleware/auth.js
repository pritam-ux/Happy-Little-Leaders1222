const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config');

const COOKIE = 'hll_session';
const ALGORITHM = 'HS256';
const ISSUER = 'happy-little-leaders';

function signToken(user) {
  // `tv` is the user's token version: bumping it (password change, "log out
  // everywhere", role change) makes every older token invalid at once.
  return jwt.sign({ sub: user._id.toString(), role: user.role, tv: user.tokenVersion || 0 }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
    algorithm: ALGORITHM,
    issuer: ISSUER,
  });
}

function cookieOptions() {
  return {
    httpOnly: true, // page scripts cannot read it, so an XSS bug cannot steal the session
    secure: config.isProd,
    sameSite: config.crossSiteCookies ? 'none' : 'lax',
    path: '/',
  };
}

function setSession(res, user) {
  const token = signToken(user);
  const { exp, iat } = jwt.decode(token);
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: (exp - iat) * 1000 });
  return token;
}

function clearSession(res) {
  res.clearCookie(COOKIE, cookieOptions());
}

function readToken(req) {
  if (req.cookies && req.cookies[COOKIE]) return req.cookies[COOKIE];
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

/** The signed-in user for this request, or null (no session, expired, or signed out everywhere). */
async function loadUser(req) {
  const token = readToken(req);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: [ALGORITHM], issuer: ISSUER });
    const user = await User.findById(payload.sub);
    if (!user || (user.tokenVersion || 0) !== (payload.tv || 0)) return null;
    return user;
  } catch {
    return null;
  }
}

async function requireAuth(req, res, next) {
  if (!readToken(req)) return res.status(401).json({ message: 'Please log in' });
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ message: 'Session expired, please log in again' });
  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Please log in' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'You do not have access to this' });
    next();
  };
}

/**
 * CSRF guard for cookie sessions: a browser always sends Origin on a
 * cross-site POST/PATCH/DELETE, so any state-changing request whose Origin is
 * not our own site is refused. (SameSite cookies are the first line; this is
 * the second.) Requests with no Origin come from non-browser clients, which
 * cannot carry a victim's cookie.
 */
function sameOriginOnly(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && !config.isAllowedOrigin(origin)) {
    return res.status(403).json({ message: 'Request blocked: unknown origin' });
  }
  next();
}

module.exports = { signToken, setSession, clearSession, loadUser, requireAuth, requireRole, sameOriginOnly, COOKIE };
