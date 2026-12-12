const request = require('supertest');
const bcrypt = require('bcryptjs');

const app = require('../../src/app');
const User = require('../../src/models/User');
const { connectTestDB, clearDatabase, disconnectTestDB } = require('../helpers/db');
const { registerUser, login } = require('../helpers/auth');

describe('Auth API', () => {
  beforeAll(connectTestDB);
  afterEach(clearDatabase);
  afterAll(disconnectTestDB);

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT without exposing the password', async () => {
      const { res } = await registerUser({ name: 'Chirag', email: 'chirag@example.com' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(typeof res.body.data.token).toBe('string');
      expect(res.body.data.token.split('.')).toHaveLength(3);
      expect(res.body.data.user).toMatchObject({
        name: 'Chirag',
        email: 'chirag@example.com',
        role: 'user',
      });
      expect(res.body.data.user.id).toBeDefined();
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('stores the password as a bcrypt hash and lowercases the email', async () => {
      const { payload } = await registerUser({
        email: 'Mixed.Case@Example.com',
        password: 'SuperSecret123',
      });

      const stored = await User.findOne({ email: 'mixed.case@example.com' }).select('+password');
      expect(stored).not.toBeNull();
      expect(stored.password).not.toBe(payload.password);
      await expect(bcrypt.compare('SuperSecret123', stored.password)).resolves.toBe(true);
    });

    it('rejects duplicate emails (case-insensitive) with 409', async () => {
      await registerUser({ email: 'duplicate@example.com' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Other', email: 'DUPLICATE@example.com', password: 'Password123' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already/i);
    });

    it.each([
      [{ name: '', email: 'a@example.com', password: 'Password123' }, /name/i],
      [{ name: 'A', email: 'not-an-email', password: 'Password123' }, /email/i],
      [{ name: 'A', email: 'a@example.com', password: 'short' }, /password/i],
      [{ email: 'a@example.com', password: 'Password123' }, /name/i],
    ])('rejects invalid registration payload %#', async (payload, messagePattern) => {
      const res = await request(app).post('/api/auth/register').send(payload);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(messagePattern);
    });

    it('never allows self-registration as an admin', async () => {
      const { res, user } = await registerUser({ role: 'admin' });

      expect(res.status).toBe(201);
      expect(user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns a token and the user for valid credentials', async () => {
      const { payload } = await registerUser({ email: 'login@example.com', password: 'Password123' });

      const res = await login('login@example.com', 'Password123');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(payload.email);
      expect(res.body.data.user.password).toBeUndefined();
      expect(typeof res.body.data.token).toBe('string');
    });

    it('rejects a wrong password with 401', async () => {
      await registerUser({ email: 'login2@example.com', password: 'Password123' });

      const res = await login('login2@example.com', 'WrongPassword');

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/invalid/i);
    });

    it('rejects an unknown email with 401', async () => {
      const res = await login('ghost@example.com', 'Password123');

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/invalid/i);
    });

    it('rejects a malformed login payload with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'x@example.com' });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/password/i);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the authenticated user', async () => {
      const { token, user } = await registerUser({ email: 'me@example.com' });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.id).toBe(user.id);
      expect(res.body.data.user.email).toBe('me@example.com');
    });

    it('rejects requests without a token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('rejects invalid tokens', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not.a.real.token');
      expect(res.status).toBe(401);
    });

    it('rejects a token whose user no longer exists', async () => {
      const { token, user } = await registerUser();
      await User.findByIdAndDelete(user.id);

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(401);
    });
  });
});
