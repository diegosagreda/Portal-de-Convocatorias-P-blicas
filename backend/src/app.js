const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const config = require('./config');
const apiRoutes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();

const allowedLocalOrigins = new Set([
  config.cors.origin,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'null',
]);

function corsOrigin(origin, callback) {
  if (!origin || allowedLocalOrigins.has(origin)) {
    callback(null, true);
    return;
  }

  try {
    const { hostname } = new URL(origin);
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      callback(null, true);
      return;
    }
  } catch (_error) {
    // Continúa al rechazo controlado abajo.
  }

  callback(null, false);
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

if (config.env !== 'test') {
  app.use(morgan('dev'));
}

app.use('/api', apiRoutes);

const frontendDir = path.resolve(__dirname, '..', '..', 'frontend');
app.use(express.static(frontendDir));

app.get(['/', '/login', '/signup', '/dashboard'], (_req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
