const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../../src/app');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { connectTestDB, clearDatabase, disconnectTestDB } = require('../helpers/db');
const { registerUser, createAdmin } = require('../helpers/auth');
const { seedEvent, createEvent, futureDate, pastDate } = require('../helpers/events');
const {
  bookTickets,
  getMyBookings,
  cancelBooking,
  seedBooking,
} = require('../helpers/bookings');

describe('Bookings API', () => {
  let admin;
  let adminToken;
  let user;
  let userToken;
  let otherUser;
  let otherToken;

  beforeAll(connectTestDB);
  beforeEach(async () => {
    const adminSession = await createAdmin();
    admin = adminSession.admin;
    adminToken = adminSession.token;

    const userSession = await registerUser({ name: 'Booking User' });
    user = userSession.user;
    userToken = userSession.token;

    const otherSession = await registerUser({ name: 'Other User' });
    otherUser = otherSession.user;
    otherToken = otherSession.token;
  });
  afterEach(clearDatabase);
  afterAll(disconnectTestDB);

  describe('POST /api/events/:id/book', () => {
    it('books tickets, decreases seats and stores the booking record', async () => {
      const event = await seedEvent({
        adminId: admin.id,
        ticketPrice: 250,
        seatsAvailable: 10,
      });

      const res = await bookTickets(userToken, event.id, 3);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        user: user.id,
        tickets: 3,
        totalPrice: 750,
        status: 'confirmed',
      });
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.bookedAt).toBeDefined();
      expect(res.body.data.event).toMatchObject({ id: event.id, name: event.name });

      const storedEvent = await Event.findById(event.id);
      expect(storedEvent.seatsAvailable).toBe(7);

      const storedBooking = await Booking.findById(res.body.data.id);
      expect(storedBooking).not.toBeNull();
      expect(storedBooking.tickets).toBe(3);
      expect(storedBooking.totalPrice).toBe(750);
      expect(storedBooking.status).toBe('confirmed');
    });

    it('allows booking exactly the remaining seats', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 4 });

      const res = await bookTickets(userToken, event.id, 4);

      expect(res.status).toBe(201);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(0);
    });

    it('rounds monetary totals to two decimal places', async () => {
      const event = await seedEvent({
        adminId: admin.id,
        ticketPrice: 49.99,
        seatsAvailable: 10,
      });

      const res = await bookTickets(userToken, event.id, 3);

      expect(res.status).toBe(201);
      expect(res.body.data.totalPrice).toBe(149.97);
    });

    it('snapshots the ticket price at booking time', async () => {
      const event = await seedEvent({
        adminId: admin.id,
        ticketPrice: 100,
        seatsAvailable: 10,
      });

      const booking = await bookTickets(userToken, event.id, 2);
      expect(booking.status).toBe(201);

      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 500 });

      const stored = await Booking.findById(booking.body.data.id);
      expect(stored.totalPrice).toBe(200);
    });

    it.each([[0], [-1], [1.5], ['two'], ['']])(
      'rejects an invalid ticket count (%p) without changing seats',
      async (tickets) => {
        const event = await seedEvent({ adminId: admin.id, seatsAvailable: 10 });

        const res = await bookTickets(userToken, event.id, tickets);

        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/tickets/i);
        expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
        expect(await Booking.countDocuments()).toBe(0);
      }
    );

    it('rejects a booking with no tickets field', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({});

      expect(res.status).toBe(400);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than are available', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 3 });

      const res = await bookTickets(userToken, event.id, 4);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/available/i);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(3);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('rejects booking a sold-out event', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 0 });

      const res = await bookTickets(userToken, event.id, 1);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/available|sold out/i);
    });

    it('rejects booking an event that has already started', async () => {
      const event = await seedEvent({ adminId: admin.id, dateTime: pastDate(1), seatsAvailable: 5 });

      const res = await bookTickets(userToken, event.id, 1);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/started|past/i);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(5);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await bookTickets(userToken, '64b000000000000000000000', 1);
      expect(res.status).toBe(404);
    });

    it('returns 400 for a malformed event id', async () => {
      const res = await bookTickets(userToken, 'not-an-id', 1);
      expect(res.status).toBe(400);
    });

    it('requires authentication', async () => {
      const event = await seedEvent({ adminId: admin.id });
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .send({ tickets: 1 });

      expect(res.status).toBe(401);
    });

    it('is race-safe: two simultaneous bookings cannot oversell', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 5 });

      const [first, second] = await Promise.all([
        bookTickets(userToken, event.id, 5),
        bookTickets(otherToken, event.id, 5),
      ]);

      const statuses = [first.status, second.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 400]);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(0);
      expect(await Booking.countDocuments({ event: event.id })).toBe(1);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the current user bookings, newest first, with event details', async () => {
      const eventOne = await seedEvent({ adminId: admin.id, name: 'First Event' });
      const eventTwo = await seedEvent({ adminId: admin.id, name: 'Second Event' });

      const older = await seedBooking({
        userId: user.id,
        eventId: eventOne.id,
        bookedAt: new Date(Date.now() - 60_000),
      });
      const newer = await seedBooking({
        userId: user.id,
        eventId: eventTwo.id,
        bookedAt: new Date(),
      });
      await seedBooking({ userId: otherUser.id, eventId: eventOne.id });

      const res = await getMyBookings(userToken);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data.map((booking) => booking.id)).toEqual([newer.id, older.id]);
      expect(res.body.data[0].event).toMatchObject({ name: 'Second Event' });
    });

    it('returns an empty array when the user has no bookings', async () => {
      const res = await getMyBookings(userToken);
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
    });

    it('requires authentication', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels the booking and returns the seats', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 10 });
      const booked = await bookTickets(userToken, event.id, 3);
      const bookingId = booked.body.data.id;

      const res = await cancelBooking(userToken, bookingId);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('cancelled');
      expect(res.body.data.cancelledAt).toBeTruthy();
      expect((await Event.findById(event.id)).seatsAvailable).toBe(10);

      const stored = await Booking.findById(bookingId);
      expect(stored.status).toBe('cancelled');
    });

    it('cannot cancel the same booking twice', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 10 });
      const booked = await bookTickets(userToken, event.id, 3);
      const bookingId = booked.body.data.id;

      await cancelBooking(userToken, bookingId);
      const res = await cancelBooking(userToken, bookingId);

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already been cancelled/i);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
    });

    it('forbids cancelling another user booking', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 10 });
      const booked = await bookTickets(userToken, event.id, 2);
      const bookingId = booked.body.data.id;

      const res = await cancelBooking(otherToken, bookingId);

      expect(res.status).toBe(403);
      expect((await Booking.findById(bookingId)).status).toBe('confirmed');
      expect((await Event.findById(event.id)).seatsAvailable).toBe(8);
    });

    it('forbids cancelling once the event has started', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 10 });
      const booked = await bookTickets(userToken, event.id, 2);
      const bookingId = booked.body.data.id;

      await Event.updateOne({ _id: event.id }, { dateTime: pastDate(1) });

      const res = await cancelBooking(userToken, bookingId);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/before the event starts/i);
      expect((await Booking.findById(bookingId)).status).toBe('confirmed');
      expect((await Event.findById(event.id)).seatsAvailable).toBe(8);
    });

    it('returns 404 for an unknown booking', async () => {
      const res = await cancelBooking(userToken, '64b000000000000000000000');
      expect(res.status).toBe(404);
    });

    it('returns 400 for a malformed booking id', async () => {
      const res = await cancelBooking(userToken, 'not-an-id');
      expect(res.status).toBe(400);
    });

    it('requires authentication', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 5 });
      const booked = await bookTickets(userToken, event.id, 1);

      const res = await request(app).post(`/api/bookings/${booked.body.data.id}/cancel`);
      expect(res.status).toBe(401);
    });
  });
});
