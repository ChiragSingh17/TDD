const express = require('express');

const { myBookings, cancelBooking } = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/me', authenticate, myBookings);
router.post('/:id/cancel', authenticate, cancelBooking);

module.exports = router;
