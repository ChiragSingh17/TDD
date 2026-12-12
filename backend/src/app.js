const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

/**
 * Express application factory.
 * Routes are mounted here; the app is exported separately from the server
 * entrypoint so integration tests can exercise it without opening a port.
 */
const app = express();

/**
 * Any localhost/127.0.0.1 port is accepted while developing so tools like Vite
 * can fall back to another port (5174, 5175, …) without breaking API calls.
 */
const isLocalhostOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (no origin), configured origins, and
      // localhost during development.
      if (!origin || env.clientOrigins.includes(origin)) return callback(null, true);
      if (env.nodeEnv !== 'production' && isLocalhostOrigin(origin)) return callback(null, true);
      // No CORS headers for unknown browser origins; the browser blocks the
      // response while non-browser clients (no Origin header) keep working.
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', uptime: process.uptime() } });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
