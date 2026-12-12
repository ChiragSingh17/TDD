const request = require('supertest');

const app = require('../../src/app');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { connectTestDB, clearDatabase, disconnectTestDB } = require('../helpers/db');
const { registerUser, createAdmin } = require('../helpers/auth');
const {
  eventPayload,
  createEvent,
  seedEvent,
  futureDate,
  pastDate,
} = require('../helpers/events');

describe('Events API', () => {
  let admin;
  let adminToken;
  let user;
  let userToken;

  beforeAll(connectTestDB);
  beforeEach(async () => {
    const adminSession = await createAdmin();
    admin = adminSession.admin;
    adminToken = adminSession.token;

    const userSession = await registerUser();
    user = userSession.user;
    userToken = userSession.token;
  });
  afterEach(clearDatabase);
  afterAll(disconnectTestDB);

  describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
      const { res } = await createEvent(adminToken, {
        eventCode: 'ROCK-2026',
        name: 'Rock Night',
        seatsAvailable: 120,
        ticketPrice: 499,
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        eventCode: 'ROCK-2026',
        name: 'Rock Night',
        seatsAvailable: 120,
        ticketPrice: 499,
        createdBy: admin.id,
      });
      expect(res.body.data.id).toBeDefined();

      const stored = await Event.findById(res.body.data.id);
      expect(stored).not.toBeNull();
    });

    it('normalises the event code to uppercase', async () => {
      const { res } = await createEvent(adminToken, { eventCode: 'mixEd-Code-1' });
      expect(res.status).toBe(201);
      expect(res.body.data.eventCode).toBe('MIXED-CODE-1');
    });

    it('rejects unauthenticated requests', async () => {
      const res = await request(app).post('/api/events').send(eventPayload());
      expect(res.status).toBe(401);
    });

    it('rejects non-admin users', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(eventPayload());

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/permission/i);
    });

    it('rejects a duplicate event code regardless of case', async () => {
      await createEvent(adminToken, { eventCode: 'UNIQUE-CODE' });

      const { res } = await createEvent(adminToken, { eventCode: 'unique-code' });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already in use/i);
    });

    it.each([
      ['eventCode', { eventCode: '' }],
      ['name', { name: '' }],
      ['venue', { venue: '   ' }],
      ['category', { category: 'magic-show' }],
      ['dateTime', { dateTime: 'not-a-date' }],
      ['ticketPrice', { ticketPrice: -10 }],
      ['ticketPrice', { ticketPrice: 'free' }],
      ['seatsAvailable', { seatsAvailable: -1 }],
      ['seatsAvailable', { seatsAvailable: 2.5 }],
    ])('rejects invalid %s values', async (field, overrides) => {
      const { res } = await createEvent(adminToken, overrides);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(typeof res.body.message).toBe('string');
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events ordered by date (public access)', async () => {
      const soon = await seedEvent({ adminId: admin.id, name: 'Soon', dateTime: futureDate(3) });
      const later = await seedEvent({ adminId: admin.id, name: 'Later', dateTime: futureDate(30) });
      await seedEvent({ adminId: admin.id, name: 'Past', dateTime: pastDate(2) });

      const res = await request(app).get('/api/events');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data.map((event) => event.name)).toEqual(['Soon', 'Later']);
      expect(res.body.data[0].id).toBe(soon.id);
      expect(res.body.data[1].id).toBe(later.id);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns a single event', async () => {
      const event = await seedEvent({ adminId: admin.id, name: 'Solo Show' });

      const res = await request(app).get(`/api/events/${event.id}`);

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Solo Show');
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(app).get('/api/events/64b000000000000000000000');
      expect(res.status).toBe(404);
    });

    it('returns 400 for a malformed id', async () => {
      const res = await request(app).get('/api/events/not-an-id');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await seedEvent({
        adminId: admin.id,
        eventCode: 'ROCK-1',
        name: 'Rock Night',
        venue: 'Arena A',
        category: 'concert',
        dateTime: futureDate(5),
        ticketPrice: 500,
      });
      await seedEvent({
        adminId: admin.id,
        eventCode: 'TECH-1',
        name: 'Tech Summit',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: futureDate(15),
        ticketPrice: 1500,
      });
      await seedEvent({
        adminId: admin.id,
        eventCode: 'SPORT-1',
        name: 'Football Final',
        venue: 'Arena B',
        category: 'sports',
        dateTime: futureDate(25),
        ticketPrice: 900,
      });
      // Past event must be excluded by default.
      await seedEvent({
        adminId: admin.id,
        eventCode: 'ROCK-PAST',
        name: 'Rock Reunion',
        venue: 'Arena A',
        category: 'concert',
        dateTime: pastDate(5),
        ticketPrice: 500,
      });
    });

    it('searches by partial, case-insensitive name', async () => {
      const res = await request(app).get('/api/events/search').query({ name: 'rock' });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe('Rock Night');
    });

    it('searches by venue', async () => {
      const res = await request(app).get('/api/events/search').query({ venue: 'arena' });

      expect(res.status).toBe(200);
      expect(res.body.data.map((event) => event.name)).toEqual([
        'Rock Night',
        'Football Final',
      ]);
    });

    it('searches by category', async () => {
      const res = await request(app).get('/api/events/search').query({ category: 'sports' });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe('Football Final');
    });

    it('searches by date range', async () => {
      const res = await request(app).get('/api/events/search').query({
        dateFrom: futureDate(10),
        dateTo: futureDate(20),
      });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe('Tech Summit');
    });

    it('treats date-only bounds as whole days', async () => {
      const eventDate = new Date(futureDate(15));
      const dateOnly = `${eventDate.getFullYear()}-${String(eventDate.getMonth() + 1).padStart(2, '0')}-${String(eventDate.getDate()).padStart(2, '0')}`;

      const res = await request(app)
        .get('/api/events/search')
        .query({ dateFrom: dateOnly, dateTo: dateOnly, name: 'Tech Summit' });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe('Tech Summit');
    });

    it('searches by price range', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 600, maxPrice: 1600 });

      expect(res.status).toBe(200);
      expect(res.body.data.map((event) => event.name)).toEqual([
        'Tech Summit',
        'Football Final',
      ]);
    });

    it('combines multiple filters', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ category: 'concert', maxPrice: 600 });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe('Rock Night');
    });

    it('can include past events on request', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ includePast: 'true', name: 'rock' });

      expect(res.status).toBe(200);
      expect(res.body.data.map((event) => event.name)).toEqual([
        'Rock Reunion',
        'Rock Night',
      ]);
    });

    it('treats regex metacharacters literally', async () => {
      await seedEvent({
        adminId: admin.id,
        name: 'C++ Meetup',
        venue: 'Lab 1',
        category: 'other',
        dateTime: futureDate(40),
      });

      const res = await request(app).get('/api/events/search').query({ name: 'C++' });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe('C++ Meetup');
    });

    it.each([
      [{ category: 'nope' }, /category/i],
      [{ dateFrom: 'not-a-date' }, /date/i],
      [{ dateFrom: futureDate(20), dateTo: futureDate(10) }, /date/i],
      [{ minPrice: 'cheap' }, /price/i],
      [{ minPrice: 1000, maxPrice: 100 }, /price/i],
      [{ minPrice: -5 }, /price/i],
    ])('rejects invalid search filters %#', async (query, messagePattern) => {
      const res = await request(app).get('/api/events/search').query(query);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(messagePattern);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update event details', async () => {
      const event = await seedEvent({ adminId: admin.id, name: 'Old Name' });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'New Name', ticketPrice: 999, category: 'theatre' });

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        name: 'New Name',
        ticketPrice: 999,
        category: 'theatre',
      });

      const stored = await Event.findById(event.id);
      expect(stored.name).toBe('New Name');
    });

    it('normalises an updated event code and rejects duplicates', async () => {
      const first = await seedEvent({ adminId: admin.id, eventCode: 'FIRST' });
      await seedEvent({ adminId: admin.id, eventCode: 'SECOND' });

      const duplicate = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'second' });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.message).toMatch(/already in use/i);

      const normalised = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'first-renamed' });

      expect(normalised.status).toBe(200);
      expect(normalised.body.data.eventCode).toBe('FIRST-RENAMED');
    });

    it('rejects invalid updates', async () => {
      const event = await seedEvent({ adminId: admin.id });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: -1 });

      expect(res.status).toBe(400);
    });

    it('rejects an empty update body', async () => {
      const event = await seedEvent({ adminId: admin.id });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/no fields/i);
    });

    it('forbids non-admin users', async () => {
      const event = await seedEvent({ adminId: admin.id });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });

      expect(res.status).toBe(403);
    });

    it('requires authentication', async () => {
      const event = await seedEvent({ adminId: admin.id });

      const res = await request(app).put(`/api/events/${event.id}`).send({ name: 'Nope' });

      expect(res.status).toBe(401);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(app)
        .put('/api/events/64b000000000000000000000')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost' });

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const event = await seedEvent({ adminId: admin.id });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(await Event.findById(event.id)).toBeNull();
    });

    it('removes bookings that belong to the deleted event', async () => {
      const event = await seedEvent({ adminId: admin.id });
      await Booking.create({
        user: user.id,
        event: event.id,
        tickets: 2,
        totalPrice: 1500,
        status: 'confirmed',
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(await Booking.countDocuments({ event: event.id })).toBe(0);
    });

    it('forbids non-admin users', async () => {
      const event = await seedEvent({ adminId: admin.id });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(app)
        .delete('/api/events/64b000000000000000000000')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats', async () => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.data.seatsAvailable).toBe(60);
    });

    it.each([[0], [-5], [2.5], ['ten']])('rejects invalid seat counts (%p)', async (seats) => {
      const event = await seedEvent({ adminId: admin.id, seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/seats/i);

      const stored = await Event.findById(event.id);
      expect(stored.seatsAvailable).toBe(10);
    });

    it('forbids non-admin users', async () => {
      const event = await seedEvent({ adminId: admin.id });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 5 });

      expect(res.status).toBe(403);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(app)
        .post('/api/events/64b000000000000000000000/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 5 });

      expect(res.status).toBe(404);
    });
  });
});
