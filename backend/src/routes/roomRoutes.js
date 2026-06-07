// =============================================================
// ROOM ROUTES
// Base: /api/rooms
// =============================================================
const express    = require('express');
const router     = express.Router();
const {
    searchRooms,
    getAllRooms,
    getRoomById,
    updateRoomStatus,
} = require('../controllers/roomController');

const authenticate          = require('../middleware/authenticate');
const { authorize, ROLES }  = require('../middleware/authorize');
const {
    validateQuery,
    roomSearchSchema,
} = require('../validators/roomValidators');

// GET /api/rooms/search — Public (anyone can search)
router.get('/search', validateQuery(roomSearchSchema), searchRooms);

// GET /api/rooms — Receptionist, Manager, Admin
router.get('/',
    authenticate,
    authorize(ROLES.RECEPTIONIST, ROLES.MANAGER, ROLES.ADMINISTRATOR, ROLES.HOUSEKEEPER),
    getAllRooms
);

// GET /api/rooms/:id — Authenticated users
router.get('/:id', authenticate, getRoomById);

// PATCH /api/rooms/:id/status — Receptionist, Admin
router.patch('/:id/status',
    authenticate,
    authorize(ROLES.RECEPTIONIST, ROLES.ADMINISTRATOR, ROLES.MANAGER),
    updateRoomStatus
);

module.exports = router;
