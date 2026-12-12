const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');

/** POST /api/auth/register */
const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body);
  res.status(201).json({ success: true, data });
});

/** POST /api/auth/login */
const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  res.json({ success: true, data });
});

/** GET /api/auth/me */
const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: authService.serializeUser(req.user) } });
});

module.exports = { register, login, me };
