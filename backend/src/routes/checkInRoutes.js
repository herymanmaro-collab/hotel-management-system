// =============================================================
// CHECK-IN ROUTES
// Base: /api/checkin
// =============================================================
const express          = require('express');
const router           = express.Router();
const { checkIn }      = require('../controllers/checkInController');
const authenticate     = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/authorize');

// POST /api/checkin/:bookingId — Receptionist, Admin
router.post('/:bookingId',
    authenticate,
    authorize(ROLES.RECEPTIONIST, ROLES.ADMINISTRATOR, ROLES.MANAGER),
    checkIn
);

module.exports = router;
