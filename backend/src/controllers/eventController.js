const eventService = require('../services/eventService');
const asyncHandler = require('../utils/asyncHandler');

/** POST /api/events (admin) */
const createEvent = asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.body, req.user.id);
  res.status(201).json({ success: true, data: event });
});

/** GET /api/events */
const listEvents = asyncHandler(async (req, res) => {
  const events = await eventService.listUpcomingEvents();
  res.json({ success: true, count: events.length, data: events });
});

/** GET /api/events/search */
const searchEvents = asyncHandler(async (req, res) => {
  const events = await eventService.searchEvents(req.query);
  res.json({ success: true, count: events.length, data: events });
});

/** GET /api/events/:id */
const getEvent = asyncHandler(async (req, res) => {
  const event = await eventService.getEventById(req.params.id);
  res.json({ success: true, data: event });
});

/** PUT /api/events/:id (admin) */
const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEvent(req.params.id, req.body);
  res.json({ success: true, data: event });
});

/** DELETE /api/events/:id (admin) */
const deleteEvent = asyncHandler(async (req, res) => {
  await eventService.deleteEvent(req.params.id);
  res.json({ success: true, message: 'Event deleted successfully' });
});

/** POST /api/events/:id/add-seats (admin) */
const addSeats = asyncHandler(async (req, res) => {
  const event = await eventService.addSeats(req.params.id, req.body.seats);
  res.json({ success: true, data: event });
});

module.exports = {
  createEvent,
  listEvents,
  searchEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  addSeats,
};
