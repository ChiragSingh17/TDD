# Test Report — Event Ticket Booking System

Generated: 2026-12-12T17:17:29.709Z

This report is produced automatically by `npm run test:ci` in the `backend` folder.
It aggregates the Jest results (`docs/junit.xml`) and the V8 coverage summary.

## Summary

| Metric | Result |
| --- | --- |
| Test suites | 4 |
| Tests | 97 |
| Failures | 0 |
| Errors | 0 |
| Runtime | 80.99s |

## Coverage

| Scope | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- |
| **All source files** | 89.95% | 81.90% | 93.22% | 91.70% |

### Coverage by file

| File | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- |
| `src/app.js` | 96.42% | 90.00% | 100.00% | 96.15% |
| `src/controllers/authController.js` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/controllers/bookingController.js` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/controllers/eventController.js` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/middleware/auth.js` | 95.83% | 91.66% | 100.00% | 100.00% |
| `src/middleware/errorHandler.js` | 50.00% | 34.61% | 50.00% | 53.84% |
| `src/middleware/notFound.js` | 75.00% | 100.00% | 0.00% | 75.00% |
| `src/models/Booking.js` | 57.14% | 100.00% | 0.00% | 57.14% |
| `src/models/Event.js` | 86.66% | 50.00% | 100.00% | 86.66% |
| `src/models/User.js` | 70.58% | 50.00% | 66.66% | 75.00% |
| `src/routes/authRoutes.js` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/routes/bookingRoutes.js` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/routes/eventRoutes.js` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/routes/index.js` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/services/authService.js` | 93.93% | 79.41% | 100.00% | 100.00% |
| `src/services/bookingService.js` | 87.50% | 78.94% | 100.00% | 91.52% |
| `src/services/eventService.js` | 93.84% | 91.66% | 100.00% | 94.16% |
| `src/utils/ApiError.js` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/utils/asyncHandler.js` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/utils/jwt.js` | 100.00% | 100.00% | 100.00% | 100.00% |

## Test suites

| Suite | Tests | Failures | Time |
| --- | --- | --- | --- |
| Events API | 51 | 0 | 43.94s |
| Bookings API | 27 | 0 | 29.04s |
| Auth API | 16 | 0 | 5.35s |
| CORS policy | 3 | 0 | 2.10s |

## How to reproduce

```bash
cd backend
npm install
# requires a running MongoDB (local or Atlas)
npm test          # tests + coverage
npm run test:ci   # tests + coverage + junit + this report
```

The integration suite uses a dedicated `event-ticket-booking-test` database and
drops it after the run, so it never touches development or production data.
