// =============================================================
// GUEST ROUTES
// Base: /api/guests
// =============================================================
const express  = require('express');
const router   = express.Router();
const {
    getAllGuests, getGuestById, updateGuest,
    changePassword, deactivateGuest, submitFeedback,
} = require('../controllers/guestController');
const authenticate         = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/authorize');

const STAFF_ROLES = [ROLES.RECEPTIONIST, ROLES.MANAGER, ROLES.ADMINISTRATOR];

// GET /api/guests — Staff only
router.get('/', authenticate, authorize(...STAFF_ROLES), getAllGuests);

// GET /api/guests/:id — Staff or own guest
router.get('/:id', authenticate, getGuestById);

// PUT /api/guests/:id — Guest (own) or Admin
router.put('/:id', authenticate, updateGuest);

// PATCH /api/guests/:id/password — Guest (own) or Admin
router.patch('/:id/password', authenticate, changePassword);

// PATCH /api/guests/:id/deactivate — Admin only
router.patch('/:id/deactivate',
    authenticate,
    authorize(ROLES.ADMINISTRATOR),
    deactivateGuest
);

// POST /api/guests/feedback — Guest only
router.post('/feedback',
    authenticate,
    authorize(ROLES.GUEST),
    submitFeedback
);

module.exports = router;
