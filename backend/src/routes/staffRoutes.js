// =============================================================
// STAFF ROUTES
// Base: /api/staff
// =============================================================
const express  = require('express');
const router   = express.Router();
const {
    getAllStaff, getStaffById, addStaff,
    updateStaff, toggleStaffStatus, resetStaffPassword,
} = require('../controllers/staffController');
const authenticate         = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/authorize');

// GET /api/staff — Manager, Admin
router.get('/',
    authenticate,
    authorize(ROLES.MANAGER, ROLES.ADMINISTRATOR),
    getAllStaff
);

// GET /api/staff/:id — Manager, Admin, or own employee
router.get('/:id', authenticate, getStaffById);

// POST /api/staff — Manager, Admin
router.post('/',
    authenticate,
    authorize(ROLES.MANAGER, ROLES.ADMINISTRATOR),
    addStaff
);

// PUT /api/staff/:id — Manager, Admin
router.put('/:id',
    authenticate,
    authorize(ROLES.MANAGER, ROLES.ADMINISTRATOR),
    updateStaff
);

// PATCH /api/staff/:id/status — Admin only
router.patch('/:id/status',
    authenticate,
    authorize(ROLES.ADMINISTRATOR),
    toggleStaffStatus
);

// PATCH /api/staff/:id/reset-password — Admin only
router.patch('/:id/reset-password',
    authenticate,
    authorize(ROLES.ADMINISTRATOR),
    resetStaffPassword
);

module.exports = router;
