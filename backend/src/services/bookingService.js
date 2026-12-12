const mongoose = require('mongoose');

const Event = require('../models/Event');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');

function assertValidId(id, label) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label} id`);
  }
}

function parseTicketCount(value) {
  const count = typeof value === 'number' ? value : Number(value);
  const isInteger = Number.isFinite(count) && Number.isInteger(count);
  if (value === '' || value === null || value === undefined || !isInteger || count < 1) {
    throw new ApiError(400, 'Number of tickets must be a whole number of at least 1');
  }
  return count;
}

function netAmount(price, tickets) {
  // Avoid floating point dust such as 149.97000000000003
  return Math.round((price * tickets + Number.EPSILON) * 100) / 100;
}

function serializeEvent(event) {
  if (!event) return null;
  if (!event.name && !event._id) return String(event); // unpopulated ObjectId
  const raw = typeof event.toObject === 'function' ? event.toObject() : event;
  return {
    id: String(raw._id || raw.id),
    eventCode: raw.eventCode,
    name: raw.name,
    venue: raw.venue,
    category: raw.category,
    dateTime: raw.dateTime,
    ticketPrice: raw.ticketPrice,
    seatsAvailable: raw.seatsAvailable,
  };
}

/** Safe, predictable booking representation for API responses. */
function serializeBooking(booking) {
  const raw = typeof booking.toObject === 'function' ? booking.toObject() : booking;
  return {
    id: String(raw._id || raw.id),
    user: raw.user && raw.user._id ? String(raw.user._id) : String(raw.user),
    event: serializeEvent(raw.event),
    tickets: raw.tickets,
    totalPrice: raw.totalPrice,
    status: raw.status,
    bookedAt: raw.bookedAt,
    cancelledAt: raw.cancelledAt || null,
  };
}

/**
 * Books tickets for an event.
 *
 * The seat decrement is a single conditional atomic update, so two people
 * booking the last seats at the same time can never oversell the event.
 * If persisting the booking fails afterwards, the seats are compensated back.
 */
async function bookTickets(userId, eventId, tickets) {
  const ticketCount = parseTicketCount(tickets);
  assertValidId(eventId, 'event');

  const event = await Event.findById(eventId);
  if (!event) throw new ApiError(404, 'Event not found');

  if (event.dateTime.getTime() <= Date.now()) {
    throw new ApiError(400, 'This event has already started and can no longer be booked');
  }
  if (ticketCount > event.seatsAvailable) {
    throw new ApiError(400, `Only ${event.seatsAvailable} seat(s) available for this event`);
  }

  const totalPrice = netAmount(event.ticketPrice, ticketCount);

  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      dateTime: { $gt: new Date() },
      seatsAvailable: { $gte: ticketCount },
    },
    { $inc: { seatsAvailable: -ticketCount } },
    { new: true }
  );

  if (!updatedEvent) {
    // Someone else took the seats (or the event started) between our read and write.
    const latest = await Event.findById(eventId);
    if (!latest) throw new ApiError(404, 'Event not found');
    if (latest.dateTime.getTime() <= Date.now()) {
      throw new ApiError(400, 'This event has already started and can no longer be booked');
    }
    throw new ApiError(400, `Only ${latest.seatsAvailable} seat(s) available for this event`);
  }

  try {
    const booking = await Booking.create({
      user: userId,
      event: eventId,
      tickets: ticketCount,
      totalPrice,
      status: 'confirmed',
      bookedAt: new Date(),
    });
    await booking.populate('event');
    return booking;
  } catch (error) {
    // Compensate: the seats were reserved but the booking could not be stored.
    await Event.updateOne({ _id: eventId }, { $inc: { seatsAvailable: ticketCount } });
    throw error;
  }
}

async function listMyBookings(userId) {
  return Booking.find({ user: userId }).populate('event').sort({ bookedAt: -1 });
}

/**
 * Cancels a booking. Only the owner may cancel, only before the event starts,
 * and only once. The status flip is atomic so double-clicks cannot refund
 * seats twice.
 */
async function cancelBooking(userId, bookingId) {
  assertValidId(bookingId, 'booking');

  const booking = await Booking.findById(bookingId).populate('event');
  if (!booking) throw new ApiError(404, 'Booking not found');

  if (String(booking.user) !== String(userId)) {
    throw new ApiError(403, 'You can only cancel your own bookings');
  }
  if (booking.status === 'cancelled') {
    throw new ApiError(409, 'This booking has already been cancelled');
  }
  if (!booking.event) {
    throw new ApiError(404, 'The event for this booking no longer exists');
  }
  if (booking.event.dateTime.getTime() <= Date.now()) {
    throw new ApiError(400, 'Bookings can only be cancelled before the event starts');
  }

  const cancelled = await Booking.findOneAndUpdate(
    { _id: bookingId, status: 'confirmed' },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { new: true }
  );

  if (!cancelled) {
    throw new ApiError(409, 'This booking has already been cancelled');
  }

  await Event.updateOne(
    { _id: booking.event._id },
    { $inc: { seatsAvailable: booking.tickets } }
  );

  await cancelled.populate('event');
  return cancelled;
}

module.exports = {
  bookTickets,
  listMyBookings,
  cancelBooking,
  serializeBooking,
  netAmount,
  parseTicketCount,
};
