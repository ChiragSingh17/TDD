const mongoose = require('mongoose');
const env = require('./env');

/**
 * Connects Mongoose to MongoDB. The URI can be overridden (used by tests).
 * @param {string} [uri]
 */
async function connectDB(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  // eslint-disable-next-line no-console
  console.log(`[db] Connected to MongoDB (${mongoose.connection.name})`);
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
