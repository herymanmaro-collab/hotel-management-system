// =============================================================
// BOOKING ROUTES
// Base: /api/bookings
// =============================================================
const express   = require('express');
const router    = express.Router();
const {
    createBooking,
    getAllBookings,
    getMyBookings,
    getBookingById,
    cancelBooking,
} = require('../controllers/bookingController');

const authenticate         = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/authorize');
const {
    validate,
    createBookingSchema,
} = require('../validators/roomValidators');

// POST /api/bookings — Guest or Receptionist
router.post('/',
    authenticate,
    authorize(ROLES.GUEST, ROLES.RECEPTIONIST, ROLES.MANAGER, ROLES.ADMINISTRATOR),
    validate(createBookingSchema),
    createBooking
);

// GET /api/bookings — Receptionist, Manager, Admin
router.get('/',
    authenticate,
    authorize(ROLES.RECEPTIONIST, ROLES.MANAGER, ROLES.ADMINISTRATOR, ROLES.ACCOUNTANT),
    getAllBookings
);

// GET /api/bookings/my — Guest (own bookings)
router.get('/my',
    authenticate,
    authorize(ROLES.GUEST),
    getMyBookings
);

// GET /api/bookings/:id — Authenticated (guests see own only)
router.get('/:id',
    authenticate,
    getBookingById
);

// PATCH /api/bookings/:id/cancel — Guest (own), Receptionist, Admin
router.patch('/:id/cancel',
    authenticate,
    authorize(ROLES.GUEST, ROLES.RECEPTIONIST, ROLES.MANAGER, ROLES.ADMINISTRATOR),
    cancelBooking
);

module.exports = router;
