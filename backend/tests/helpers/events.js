const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const Event = require('../../src/models/Event');

let counter = 0;

function futureDate(daysAhead = 7) {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(daysAgo = 7) {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

function eventPayload(overrides = {}) {
  counter += 1;
  return {
    eventCode: `EVT-${Date.now()}-${counter}`,
    name: 'Moonlight Music Festival',
    venue: 'Phoenix Arena',
    category: 'concert',
    dateTime: futureDate(10),
    ticketPrice: 750,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Creates an event through the API using the given admin token. */
async function createEvent(token, overrides = {}) {
  const payload = eventPayload(overrides);
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(payload);
  return { res, payload };
}

/** Seeds an event straight into MongoDB (useful for list/search scenarios). */
async function seedEvent({ adminId, ...overrides } = {}) {
  return Event.create({
    ...eventPayload(overrides),
    createdBy: adminId || new mongoose.Types.ObjectId(),
  });
}

module.exports = { eventPayload, createEvent, seedEvent, futureDate, pastDate };
