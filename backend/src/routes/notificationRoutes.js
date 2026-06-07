// =============================================================
// NOTIFICATION ROUTES
// Base: /api/notifications
// =============================================================
const express  = require('express');
const router   = express.Router();
const {
    getAllNotifications, getMyNotifications,
    getPendingNotifications, markAsSent,
    dispatchPending, createNotification,
} = require('../controllers/notificationController');
const authenticate         = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/authorize');

const ADMIN_ROLES = [ROLES.ADMINISTRATOR, ROLES.MANAGER];

// GET /api/notifications — All (Admin/Manager)
router.get('/', authenticate, authorize(...ADMIN_ROLES), getAllNotifications);

// GET /api/notifications/my — Guest own notifications
router.get('/my', authenticate, authorize(ROLES.GUEST), getMyNotifications);

// GET /api/notifications/pending — Unsent queue
router.get('/pending', authenticate, authorize(...ADMIN_ROLES), getPendingNotifications);

// POST /api/notifications/dispatch — Dispatch all pending
router.post('/dispatch', authenticate, authorize(...ADMIN_ROLES), dispatchPending);

// POST /api/notifications — Create manual notification
router.post('/', authenticate, authorize(...ADMIN_ROLES), createNotification);

// PATCH /api/notifications/:id/send — Mark single as sent
router.patch('/:id/send', authenticate, authorize(...ADMIN_ROLES), markAsSent);

module.exports = router;
