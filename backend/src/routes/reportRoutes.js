// =============================================================
// REPORT ROUTES
// Base: /api/reports
// =============================================================
const express  = require('express');
const router   = express.Router();
const {
    occupancyReport, financialReport,
    housekeepingReport, maintenanceReport,
    getAllReports,
} = require('../controllers/reportController');
const authenticate         = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/authorize');

const REPORT_ROLES = [
    ROLES.MANAGER, ROLES.ADMINISTRATOR,
    ROLES.ACCOUNTANT, ROLES.CASHIER,
];

router.get('/',             authenticate, authorize(...REPORT_ROLES), getAllReports);
router.get('/occupancy',    authenticate, authorize(...REPORT_ROLES), occupancyReport);
router.get('/financial',    authenticate, authorize(ROLES.ACCOUNTANT, ROLES.CASHIER, ROLES.ADMINISTRATOR, ROLES.MANAGER), financialReport);
router.get('/housekeeping', authenticate, authorize(ROLES.MANAGER, ROLES.ADMINISTRATOR), housekeepingReport);
router.get('/maintenance',  authenticate, authorize(ROLES.MANAGER, ROLES.ADMINISTRATOR), maintenanceReport);

module.exports = router;
