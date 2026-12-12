/**
 * Wraps an async route handler so rejected promises are forwarded to
 * Express' error handling middleware. Keeps controllers free of try/catch noise.
 */
const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

module.exports = asyncHandler;
