// =============================================================
// MAINTENANCE ROUTES
// Base: /api/maintenance
// =============================================================
const express  = require('express');
const router   = express.Router();
const {
    getAllRequests, getMyRequests, getRequestById,
    createRequest, updateRequestStatus, assignRequest,
} = require('../controllers/maintenanceController');
const authenticate         = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/authorize');

const MAINT_VIEW_ROLES = [
    ROLES.MAINTENANCE, ROLES.MANAGER,
    ROLES.ADMINISTRATOR, ROLES.RECEPTIONIST,
];

// GET /api/maintenance — All requests
router.get('/', authenticate, authorize(...MAINT_VIEW_ROLES), getAllRequests);

// GET /api/maintenance/my — Maintenance staff sees own
router.get('/my', authenticate, authorize(ROLES.MAINTENANCE), getMyRequests);

// GET /api/maintenance/:id — Single request
router.get('/:id', authenticate, authorize(...MAINT_VIEW_ROLES), getRequestById);

// POST /api/maintenance — Create request (any employee)
router.post('/',
    authenticate,
    authorize(
        ROLES.MAINTENANCE, ROLES.HOUSEKEEPER, ROLES.RECEPTIONIST,
        ROLES.MANAGER, ROLES.ADMINISTRATOR
    ),
    createRequest
);

// PATCH /api/maintenance/:id/status — Update status
router.patch('/:id/status',
    authenticate,
    authorize(ROLES.MAINTENANCE, ROLES.MANAGER, ROLES.ADMINISTRATOR),
    updateRequestStatus
);

// PATCH /api/maintenance/:id/assign — Assign to staff
router.patch('/:id/assign',
    authenticate,
    authorize(ROLES.MANAGER, ROLES.ADMINISTRATOR),
    assignRequest
);

module.exports = router;
