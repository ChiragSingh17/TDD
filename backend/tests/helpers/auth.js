const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');

let counter = 0;

function uniqueEmail(prefix = 'user') {
  counter += 1;
  return `${prefix}.${Date.now()}.${counter}@example.com`;
}

async function registerUser(overrides = {}) {
  const password = overrides.password || 'Password123';
  const payload = {
    name: 'Test User',
    email: uniqueEmail(),
    password,
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return {
    res,
    payload,
    token: res.body?.data?.token,
    user: res.body?.data?.user,
  };
}

async function login(email, password) {
  return request(app).post('/api/auth/login').send({ email, password });
}

async function createAdmin(overrides = {}) {
  const password = overrides.password || 'Admin@12345';
  const admin = await User.create({
    name: 'Admin User',
    email: uniqueEmail('admin'),
    password,
    role: 'admin',
    ...overrides,
  });
  const res = await login(admin.email, password);
  return { admin, token: res.body?.data?.token, password };
}

module.exports = { registerUser, login, createAdmin, uniqueEmail };
