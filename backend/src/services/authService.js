const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/jwt');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Explicit, safe representation of a user (never leaks the password). */
function serializeUser(user) {
  const raw = typeof user.toObject === 'function' ? user.toObject() : user;
  return {
    id: String(raw._id || raw.id),
    name: raw.name,
    email: raw.email,
    role: raw.role,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/**
 * Registers a new customer account. Self-service registration is always
 * limited to the `user` role; admins are provisioned via the seed script.
 */
async function register({ name, email, password } = {}) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = normalizeEmail(email);

  if (!cleanName) throw new ApiError(400, 'Name is required');
  if (!cleanEmail) throw new ApiError(400, 'Email is required');
  if (!EMAIL_PATTERN.test(cleanEmail)) {
    throw new ApiError(400, 'A valid email address is required');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    password,
    role: 'user',
  });

  return { user: serializeUser(user), token: signToken(user) };
}

/** Authenticates an email/password pair and issues a JWT. */
async function login({ email, password } = {}) {
  const cleanEmail = normalizeEmail(email);

  if (!cleanEmail) throw new ApiError(400, 'Email is required');
  if (typeof password !== 'string' || password.length === 0) {
    throw new ApiError(400, 'Password is required');
  }

  const user = await User.findOne({ email: cleanEmail }).select('+password');
  const passwordMatches = user ? await user.comparePassword(password) : false;

  if (!user || !passwordMatches) {
    // Same message for unknown email and wrong password to avoid user enumeration.
    throw new ApiError(401, 'Invalid email or password');
  }

  return { user: serializeUser(user), token: signToken(user) };
}

module.exports = { register, login, serializeUser };
