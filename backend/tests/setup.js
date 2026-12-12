// Environment used by the Jest suite. Kept deterministic so tests never
// depend on a developer's local .env file.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-key-for-automated-tests';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
