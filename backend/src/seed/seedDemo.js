/**
 * Seeds demo accounts, events and a couple of bookings so the UI can be
 * explored immediately. Idempotent — safe to run more than once.
 *
 * Run with: npm run seed:demo
 */
const mongoose = require('mongoose');

const env = require('../config/env');
const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');

const DEMO_USER = {
  name: 'Demo Customer',
  email: 'demo@eventide.test',
  password: 'Demo@12345',
  role: 'user',
};

const ADMIN = {
  name: 'Eventide Admin',
  email: 'admin@eventide.test',
  password: 'Admin@12345',
  role: 'admin',
};

function daysFromNow(days, hour = 19, minute = 30) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

const EVENTS = [
  {
    eventCode: 'NOVA-LIVE',
    name: 'Nova Live: Neon Nights',
    venue: 'Phoenix Arena, Mumbai',
    category: 'concert',
    dateTime: daysFromNow(6, 20, 0),
    ticketPrice: 1499,
    seatsAvailable: 180,
  },
  {
    eventCode: 'REACT-2026',
    name: 'React & Beyond 2026',
    venue: 'Bengaluru International Convention Centre',
    category: 'conference',
    dateTime: daysFromNow(12, 9, 30),
    ticketPrice: 2499,
    seatsAvailable: 300,
  },
  {
    eventCode: 'TITANS-DYNAMOS',
    name: 'Mumbai Titans vs Delhi Dynamos',
    venue: 'Wankhede Stadium, Mumbai',
    category: 'sports',
    dateTime: daysFromNow(4, 18, 0),
    ticketPrice: 899,
    seatsAvailable: 120,
  },
  {
    eventCode: 'LAST-ACT',
    name: 'The Last Act — A Stage Reading',
    venue: 'Prithvi Theatre, Mumbai',
    category: 'theatre',
    dateTime: daysFromNow(9, 19, 0),
    ticketPrice: 1200,
    seatsAvailable: 80,
  },
  {
    eventCode: 'INDIE-FRINGE',
    name: 'Indie Fringe Festival',
    venue: 'Rangshila Amphitheatre, Pune',
    category: 'other',
    dateTime: daysFromNow(18, 17, 0),
    ticketPrice: 499,
    seatsAvailable: 200,
  },
  {
    eventCode: 'SYMPHONY-STARS',
    name: 'Symphony Under the Stars',
    venue: 'Jawaharlal Nehru Stadium, Delhi',
    category: 'concert',
    dateTime: daysFromNow(25, 19, 30),
    ticketPrice: 1999,
    seatsAvailable: 150,
  },
  {
    eventCode: 'FOUNDERS-MEET',
    name: 'Startup Founders Meetup',
    venue: 'T-Hub, Hyderabad',
    category: 'conference',
    dateTime: daysFromNow(2, 18, 30),
    ticketPrice: 0,
    seatsAvailable: 60,
  },
  {
    eventCode: 'MARATHON-FINALS',
    name: 'City Marathon Finals',
    venue: 'Marine Drive, Mumbai',
    category: 'sports',
    dateTime: daysFromNow(35, 6, 0),
    ticketPrice: 250,
    seatsAvailable: 500,
  },
  {
    eventCode: 'SPRING-JAZZ',
    name: 'Spring Jazz Evening',
    venue: 'Blue Frog, Mumbai',
    category: 'concert',
    dateTime: daysFromNow(-5, 20, 0),
    ticketPrice: 999,
    seatsAvailable: 0,
  },
];

async function ensureUser({ name, email, password, role }) {
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== role) {
      existing.role = role;
      await existing.save();
    }
    return existing;
  }
  return User.create({ name, email, password, role });
}

async function ensureDemoBookings(user, eventsByCode) {
  const confirmed = eventsByCode.get('NOVA-LIVE');
  if (confirmed && !(await Booking.exists({ user: user._id, event: confirmed._id }))) {
    const tickets = 2;
    const totalPrice = confirmed.ticketPrice * tickets;
    await Event.updateOne({ _id: confirmed._id }, { $inc: { seatsAvailable: -tickets } });
    await Booking.create({
      user: user._id,
      event: confirmed._id,
      tickets,
      totalPrice,
      status: 'confirmed',
      bookedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    });
  }

  const cancelled = eventsByCode.get('LAST-ACT');
  if (cancelled && !(await Booking.exists({ user: user._id, event: cancelled._id }))) {
    const tickets = 1;
    await Booking.create({
      user: user._id,
      event: cancelled._id,
      tickets,
      totalPrice: cancelled.ticketPrice * tickets,
      status: 'cancelled',
      bookedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
      cancelledAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    });
  }
}

async function seedDemo() {
  await mongoose.connect(env.mongoUri);

  const admin = await ensureUser(ADMIN);
  const demoUser = await ensureUser(DEMO_USER);

  const eventsByCode = new Map();
  for (const definition of EVENTS) {
    const { seatsAvailable, ...details } = definition;
    const event = await Event.findOneAndUpdate(
      { eventCode: definition.eventCode },
      // Keep live seat counts on re-runs; only seed them when inserting.
      {
        $set: details,
        $setOnInsert: { seatsAvailable, createdBy: admin._id },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    eventsByCode.set(definition.eventCode, event);
  }

  await ensureDemoBookings(demoUser, eventsByCode);

  // eslint-disable-next-line no-console
  console.log(`[seed] Demo catalogue ready: ${EVENTS.length} events.`);
  // eslint-disable-next-line no-console
  console.log(`[seed] Customer: ${DEMO_USER.email} / ${DEMO_USER.password}`);
  // eslint-disable-next-line no-console
  console.log(`[seed] Admin:    ${ADMIN.email} / ${ADMIN.password}`);

  await mongoose.disconnect();
}

seedDemo().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error('[seed] Failed to seed demo data:', error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
