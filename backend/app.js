const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const config = require('./config');
const limits = require('./lib/limits');
const { sameOriginOnly } = require('./middleware/auth');

// Query operators arriving inside user input ({"$gt": ""}) are treated as plain values
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

app.use(helmet({
  // This server only returns JSON, so nothing may be loaded or framed from it
  contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
  crossOriginResourcePolicy: { policy: 'same-site' },
  hsts: config.isProd ? { maxAge: 31536000, includeSubDomains: true } : false,
}));
app.use(cors({
  origin(origin, done) {
    // No Origin header = same-origin page load, a proxy, or a server-side client
    done(null, !origin || config.isAllowedOrigin(origin));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
}));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));

app.use('/api', limits.api, sameOriginOnly, (_req, res, next) => {
  res.set('Cache-Control', 'no-store'); // personal data must not sit in shared caches
  next();
});

app.get('/api/health', (_req, res) => {
  const db = mongoose.connection.readyState === 1;
  res.status(db ? 200 : 503).json({ ok: db, service: 'happy-little-leaders', database: db ? 'connected' : 'unavailable' });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/inquiries', require('./routes/inquiries'));
app.use('/api/visits', require('./routes/visits'));
app.use('/api/newsletter', require('./routes/newsletter'));
app.use('/api/activity', require('./routes/activity'));
app.use('/api/diary', require('./routes/diary'));
app.use('/api/photos', require('./routes/photos'));
app.use('/api/events', require('./routes/events'));
app.use('/api/fees', require('./routes/fees'));
app.use('/api/testimonials', require('./routes/testimonials'));

app.use('/api', (_req, res) => res.status(404).json({ message: 'Not found' }));

// Errors: say what the visitor can act on, keep internals in the server log.
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Request body is not valid JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'That file is too large. Photos can be up to 3 MB.' });
  if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: 'Some of the details sent are not valid' });
  if (err.code === 11000) return res.status(409).json({ message: 'That already exists' });
  if (!config.isTest) console.error(err);
  res.status(500).json({ message: 'Something went wrong on our side. Please try again.' });
});

module.exports = app;
