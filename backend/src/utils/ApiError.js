/**
 * ApiError is an Error subclass that carries an HTTP status code.
 * Throwing one of these from any layer lets the central error handler
 * return a consistent, meaningful response to the client.
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode HTTP status code
   * @param {string} message human readable message
   * @param {Array<{field?: string, message: string}>} [details] optional field errors
   */
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
