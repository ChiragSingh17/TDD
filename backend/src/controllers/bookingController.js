const bookingService = require('../services/bookingService');
const asyncHandler = require('../utils/asyncHandler');

/** POST /api/events/:id/book */
const bookTickets = asyncHandler(async (req, res) => {
  const booking = await bookingService.bookTickets(
    req.user.id,
    req.params.id,
    req.body.tickets
  );
  res.status(201).json({ success: true, data: bookingService.serializeBooking(booking) });
});

/** GET /api/bookings/me */
const myBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.listMyBookings(req.user.id);
  res.json({
    success: true,
    count: bookings.length,
    data: bookings.map(bookingService.serializeBooking),
  });
});

/** POST /api/bookings/:id/cancel */
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking(req.user.id, req.params.id);
  res.json({ success: true, data: bookingService.serializeBooking(booking) });
});

module.exports = { bookTickets, myBookings, cancelBooking };
