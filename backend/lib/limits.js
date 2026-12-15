const rateLimit = require('express-rate-limit');
const config = require('../config');

const make = (windowMinutes, max, message, keyGenerator) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.isTest,
    message: { message },
    ...(keyGenerator ? { keyGenerator } : {}),
  });

module.exports = {
  // Everything under /api
  api: make(15, 300, 'Too many requests. Please slow down and try again shortly.'),
  // Password guessing: counted per visitor AND per email, so one address cannot be hammered
  login: make(15, 10, 'Too many login attempts. Please wait 15 minutes and try again.', (req) =>
    `${req.ip}|${String(req.body?.email || '').toLowerCase().slice(0, 254)}`),
  register: make(60, 20, 'Too many new accounts from this network. Please try again later.'),
  // Public forms (enquiry, visit, newsletter): stops a script flooding the school's inbox
  forms: make(60, 60, 'Too many submissions. Please call us instead, or try again later.'),
  // Photo uploads from the dashboards
  uploads: make(60, 120, 'Too many photos uploaded in the last hour. Please try again later.'),
};
