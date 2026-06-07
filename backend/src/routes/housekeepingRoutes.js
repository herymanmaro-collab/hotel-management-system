// =============================================================
// HOUSEKEEPING ROUTES
// Base: /api/housekeeping
// =============================================================
const express  = require('express');
const router   = express.Router();
const {
    getAllTasks, getMyTasks, getTaskById,
    createTask, updateTaskStatus, assignTask,
} = require('../controllers/housekeepingController');
const authenticate         = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/authorize');

const HK_VIEW_ROLES = [ROLES.HOUSEKEEPER, ROLES.RECEPTIONIST, ROLES.MANAGER, ROLES.ADMINISTRATOR];
const HK_MANAGE_ROLES = [ROLES.MANAGER, ROLES.ADMINISTRATOR, ROLES.RECEPTIONIST];

// GET /api/housekeeping — View all tasks
router.get('/', authenticate, authorize(...HK_VIEW_ROLES), getAllTasks);

// GET /api/housekeeping/my — Housekeeper sees own tasks
router.get('/my', authenticate, authorize(ROLES.HOUSEKEEPER), getMyTasks);

// GET /api/housekeeping/:id — Single task
router.get('/:id', authenticate, authorize(...HK_VIEW_ROLES), getTaskById);

// POST /api/housekeeping — Create task
router.post('/', authenticate, authorize(...HK_MANAGE_ROLES), createTask);

// PATCH /api/housekeeping/:id/status — Update status
router.patch('/:id/status',
    authenticate,
    authorize(ROLES.HOUSEKEEPER, ROLES.MANAGER, ROLES.ADMINISTRATOR),
    updateTaskStatus
);

// PATCH /api/housekeeping/:id/assign — Assign to housekeeper
router.patch('/:id/assign',
    authenticate,
    authorize(ROLES.MANAGER, ROLES.ADMINISTRATOR),
    assignTask
);

module.exports = router;
