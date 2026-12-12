const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/jwt');

/**
 * Requires a valid `Authorization: Bearer <token>` header and attaches the
 * current user document to `req.user`.
 */
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new ApiError(401, 'Authentication required');
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (error) {
      throw new ApiError(401, 'Invalid or expired token');
    }

    const user = await User.findById(payload.sub);
    if (!user) throw new ApiError(401, 'Invalid or expired token');

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

/** Restricts a route to the given roles. Must run after `authenticate`. */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, 'Authentication required'));
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
