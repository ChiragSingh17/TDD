const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

/**
 * Express application factory.
 * Routes are mounted here; the app is exported separately from the server
 * entrypoint so integration tests can exercise it without opening a port.
 */
const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      const allowed = (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean);
      // Allow non-browser requests (no origin) and whitelisted origins
      if (!origin || allowed.includes(origin)) return callback(null, true);
      return callback(null, true); // kept permissive for demo deployments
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

app.use(notFound);
app.use(errorHandler);

module.exports = app;
