const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/error');

const app = express();
const limiter = (windowMs, limit, extra = {}) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, ...extra });

app.use(helmet());
app.use(cors({ origin: env.clientOrigin.split(','), credentials: true }));
app.use(express.json({ limit: '100kb' }));
if (env.nodeEnv !== 'test') app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// Global limiter, plus much stricter ones on credential endpoints.
app.use('/api/v1', limiter(15 * 60 * 1000, 300));
app.use('/api/v1/auth/login', limiter(15 * 60 * 1000, 10, { message: { success: false, message: 'Too many attempts, try again later' } }));
app.use('/api/v1/auth/register', limiter(60 * 60 * 1000, 20));

// Strip Mongo operators ($...) and dotted keys from user input to block NoSQL injection.
app.use((req, _res, next) => {
  const clean = (o) => {
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      if (k.startsWith('$') || k.includes('.')) delete o[k];
      else clean(o[k]);
    }
  };
  clean(req.body); clean(req.query); clean(req.params);
  next();
});

app.use('/api/v1', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
