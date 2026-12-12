const ApiError = require('../utils/ApiError');

/**
 * Central error handler. Translates known error types into a consistent
 * JSON envelope: { success: false, message, details? }.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  // Mongoose schema validation errors -> flatten into field messages
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  }

  // Duplicate key (race-safe catch for unique indexes, e.g. event code/email)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const value = err.keyValue ? err.keyValue[field] : undefined;
    message = value
      ? `A record with this ${field} already exists: ${value}`
      : 'A record with these details already exists';
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in request body';
  }

  if (statusCode >= 500) {
    // Keep stack traces in server logs only
    // eslint-disable-next-line no-console
    console.error('[server] Unhandled error:', err);
  }

  const body = { success: false, message };
  if (details) body.details = details;

  res.status(statusCode).json(body);
};

module.exports = errorHandler;
