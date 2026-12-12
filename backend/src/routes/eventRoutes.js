const express = require('express');

const {
  createEvent,
  listEvents,
  searchEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  addSeats,
} = require('../controllers/eventController');
const { bookTickets } = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Public reads
router.get('/search', searchEvents); // must be declared before /:id
router.get('/', listEvents);
router.get('/:id', getEvent);

// Admin-only writes
router.post('/', authenticate, authorize('admin'), createEvent);
router.post('/:id/book', authenticate, bookTickets);
router.put('/:id', authenticate, authorize('admin'), updateEvent);
router.delete('/:id', authenticate, authorize('admin'), deleteEvent);
router.post('/:id/add-seats', authenticate, authorize('admin'), addSeats);

module.exports = router;
