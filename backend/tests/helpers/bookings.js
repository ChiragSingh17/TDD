const request = require('supertest');
const app = require('../../src/app');
const Booking = require('../../src/models/Booking');

async function bookTickets(token, eventId, tickets) {
  return request(app)
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', `Bearer ${token}`)
    .send({ tickets });
}

async function getMyBookings(token) {
  return request(app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);
}

async function cancelBooking(token, bookingId) {
  return request(app)
    .post(`/api/bookings/${bookingId}/cancel`)
    .set('Authorization', `Bearer ${token}`);
}

/** Seeds a booking directly, e.g. to test listings and ownership checks. */
function seedBooking({ userId, eventId, ...overrides }) {
  return Booking.create({
    user: userId,
    event: eventId,
    tickets: 2,
    totalPrice: 1000,
    status: 'confirmed',
    ...overrides,
  });
}

module.exports = { bookTickets, getMyBookings, cancelBooking, seedBooking };
