const mongoose = require('mongoose');

const TEST_URI =
  process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/event-ticket-booking-test';

/**
 * Integration tests run against a real MongoDB database (a dedicated test
 * database on the local/Atlas server), never an in-memory mock. This keeps
 * unique indexes and atomic operators under test.
 */
async function connectTestDB() {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_URI);
  }
}

async function clearDatabase() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

async function disconnectTestDB() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

module.exports = { connectTestDB, clearDatabase, disconnectTestDB, TEST_URI };
