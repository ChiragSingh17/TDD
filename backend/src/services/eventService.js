const mongoose = require('mongoose');

const Event = require('../models/Event');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');

const { CATEGORIES } = Event;

/** Escapes user input so it can be used safely inside a MongoDB regex. */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function requireString(value, label, maxLength) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ApiError(400, `${label} is required`);
  }
  const trimmed = value.trim();
  if (maxLength && trimmed.length > maxLength) {
    throw new ApiError(400, `${label} cannot exceed ${maxLength} characters`);
  }
  return trimmed;
}

function parseNonNegativeNumber(value, label) {
  const num = typeof value === 'number' ? value : Number(value);
  if (value === '' || value === null || !Number.isFinite(num)) {
    throw new ApiError(400, `${label} must be a number`);
  }
  if (num < 0) throw new ApiError(400, `${label} cannot be negative`);
  return num;
}

function parseWholeNumber(value, label, min = 0) {
  const num = typeof value === 'number' ? value : Number(value);
  if (value === '' || value === null || !Number.isFinite(num) || !Number.isInteger(num)) {
    throw new ApiError(400, `${label} must be a whole number`);
  }
  if (num < min) {
    throw new ApiError(400, `${label} must be at least ${min}`);
  }
  return num;
}

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDate(value, label, { endOfDay = false } = {}) {
  let normalized = value;
  // A date-only bound (e.g. from an <input type="date">) covers the whole day.
  if (typeof value === 'string' && DATE_ONLY_PATTERN.test(value.trim())) {
    normalized = `${value.trim()}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}`;
  }
  const date = normalized instanceof Date ? normalized : new Date(normalized);
  if (value === null || value === undefined || value === '' || Number.isNaN(date.getTime())) {
    throw new ApiError(400, `A valid ${label} is required`);
  }
  return date;
}

function parseCategory(value) {
  const category = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!CATEGORIES.includes(category)) {
    throw new ApiError(400, `Category must be one of: ${CATEGORIES.join(', ')}`);
  }
  return category;
}

/**
 * Validates and normalises event input. When `partial` is true (updates),
 * only the supplied fields are validated; otherwise every required field
 * must be present.
 */
function normalizeEventInput(data = {}, { partial = false } = {}) {
  const input = data && typeof data === 'object' ? data : {};
  const clean = {};
  const has = (field) => input[field] !== undefined;

  if (!partial || has('eventCode')) {
    clean.eventCode = requireString(input.eventCode, 'Event code', 40).toUpperCase();
  }
  if (!partial || has('name')) {
    clean.name = requireString(input.name, 'Event name', 160);
  }
  if (!partial || has('venue')) {
    clean.venue = requireString(input.venue, 'Venue', 160);
  }
  if (!partial || has('category')) {
    clean.category = parseCategory(input.category);
  }
  if (!partial || has('dateTime')) {
    clean.dateTime = parseDate(input.dateTime, 'event date and time');
  }
  if (!partial || has('ticketPrice')) {
    clean.ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'Ticket price');
  }
  if (!partial || has('seatsAvailable')) {
    clean.seatsAvailable = parseWholeNumber(input.seatsAvailable, 'Seats available', 0);
  }

  if (partial && Object.keys(clean).length === 0) {
    throw new ApiError(400, 'No fields to update');
  }

  return clean;
}

async function createEvent(data, userId) {
  const clean = normalizeEventInput(data);

  const existing = await Event.findOne({ eventCode: clean.eventCode });
  if (existing) {
    throw new ApiError(409, `Event code "${clean.eventCode}" is already in use`);
  }

  try {
    return await Event.create({ ...clean, createdBy: userId });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, `Event code "${clean.eventCode}" is already in use`);
    }
    throw error;
  }
}

function listUpcomingEvents() {
  return Event.find({ dateTime: { $gte: new Date() } }).sort({ dateTime: 1 });
}

async function getEventById(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid event id');
  }
  const event = await Event.findById(id);
  if (!event) throw new ApiError(404, 'Event not found');
  return event;
}

/**
 * Searches events. Upcoming events only by default; pass includePast=true to
 * search the full catalogue. Supports name, venue, category, date and price
 * ranges and combines all supplied filters with AND semantics.
 */
async function searchEvents(filters = {}) {
  const query = {};
  const now = new Date();
  const includePast = String(filters.includePast) === 'true';

  if (filters.name !== undefined && String(filters.name).trim() !== '') {
    query.name = { $regex: escapeRegex(String(filters.name).trim()), $options: 'i' };
  }
  if (filters.venue !== undefined && String(filters.venue).trim() !== '') {
    query.venue = { $regex: escapeRegex(String(filters.venue).trim()), $options: 'i' };
  }
  if (filters.category !== undefined && String(filters.category).trim() !== '') {
    query.category = parseCategory(filters.category);
  }

  const dateRange = {};
  if (!includePast) dateRange.$gte = now;
  if (filters.dateFrom !== undefined && filters.dateFrom !== '') {
    const from = parseDate(filters.dateFrom, 'start date');
    if (includePast || from > now) dateRange.$gte = from;
  }
  if (filters.dateTo !== undefined && filters.dateTo !== '') {
    dateRange.$lte = parseDate(filters.dateTo, 'end date', { endOfDay: true });
  }
  if (dateRange.$gte && dateRange.$lte && dateRange.$gte > dateRange.$lte) {
    throw new ApiError(400, 'Start date must be before or equal to the end date');
  }
  if (Object.keys(dateRange).length > 0) query.dateTime = dateRange;

  const priceRange = {};
  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    priceRange.$gte = parseNonNegativeNumber(filters.minPrice, 'Minimum price');
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    priceRange.$lte = parseNonNegativeNumber(filters.maxPrice, 'Maximum price');
  }
  if (
    priceRange.$gte !== undefined &&
    priceRange.$lte !== undefined &&
    priceRange.$gte > priceRange.$lte
  ) {
    throw new ApiError(400, 'Minimum price cannot be greater than maximum price');
  }
  if (Object.keys(priceRange).length > 0) query.ticketPrice = priceRange;

  return Event.find(query).sort({ dateTime: 1 });
}

async function updateEvent(id, data) {
  const event = await getEventById(id);
  const clean = normalizeEventInput(data, { partial: true });

  if (clean.eventCode && clean.eventCode !== event.eventCode) {
    const duplicate = await Event.findOne({
      eventCode: clean.eventCode,
      _id: { $ne: event._id },
    });
    if (duplicate) {
      throw new ApiError(409, `Event code "${clean.eventCode}" is already in use`);
    }
  }

  Object.assign(event, clean);
  try {
    await event.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, `Event code "${clean.eventCode}" is already in use`);
    }
    throw error;
  }
  return event;
}

async function deleteEvent(id) {
  const event = await getEventById(id);
  // Keep the data store consistent: bookings cannot exist without their event.
  await Booking.deleteMany({ event: event._id });
  await event.deleteOne();
}

async function addSeats(id, seats) {
  const amount = parseWholeNumber(seats, 'Number of seats', 1);
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid event id');

  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { seatsAvailable: amount } },
    { new: true, runValidators: true }
  );
  if (!event) throw new ApiError(404, 'Event not found');
  return event;
}

module.exports = {
  createEvent,
  listUpcomingEvents,
  getEventById,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
  normalizeEventInput,
};
