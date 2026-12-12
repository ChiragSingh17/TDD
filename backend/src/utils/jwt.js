const jwt = require('jsonwebtoken');
const env = require('../config/env');

/** Signs a JWT containing the user id and role. */
function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

/** Verifies a JWT and returns its payload. Throws on invalid/expired tokens. */
function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

module.exports = { signToken, verifyToken };
