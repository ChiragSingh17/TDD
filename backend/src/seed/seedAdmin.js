/**
 * Creates or promotes the admin account configured through environment
 * variables. Run with: npm run seed:admin
 */
const mongoose = require('mongoose');

const env = require('../config/env');
const User = require('../models/User');

async function seedAdmin() {
  await mongoose.connect(env.mongoUri);

  const name = process.env.ADMIN_NAME || 'Eventide Admin';
  const email = (process.env.ADMIN_EMAIL || 'admin@eventide.test').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';

  let user = await User.findOne({ email });

  if (user) {
    user.name = name;
    user.role = 'admin';
    user.password = password; // re-hashed by the model's pre-save hook
    await user.save();
    // eslint-disable-next-line no-console
    console.log(`[seed] Admin account updated: ${email}`);
  } else {
    user = await User.create({ name, email, password, role: 'admin' });
    // eslint-disable-next-line no-console
    console.log(`[seed] Admin account created: ${email}`);
  }

  // eslint-disable-next-line no-console
  console.log('[seed] Use the ADMIN_PASSWORD from your .env to sign in.');
  await mongoose.disconnect();
}

seedAdmin().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error('[seed] Failed to seed admin:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
