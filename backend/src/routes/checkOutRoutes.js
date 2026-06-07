// =============================================================
// CHECK-OUT ROUTES
// Base: /api/checkout
// =============================================================
const express              = require('express');
const router               = express.Router();
const {
    previewCharges,
    checkOut,
    getInvoice,
}                          = require('../controllers/checkOutController');
const authenticate         = require('../middleware/authenticate');
const { authorize, ROLES } = require('../middleware/authorize');

const BILLING_ROLES = [
    ROLES.RECEPTIONIST,
    ROLES.ACCOUNTANT,
    ROLES.CASHIER,
    ROLES.ADMINISTRATOR,
    ROLES.MANAGER,
];

// GET  /api/checkout/:bookingId/preview — Billing roles
router.get('/:bookingId/preview',
    authenticate,
    authorize(...BILLING_ROLES),
    previewCharges
);

// POST /api/checkout/:bookingId — Billing roles
router.post('/:bookingId',
    authenticate,
    authorize(...BILLING_ROLES),
    checkOut
);

// GET  /api/checkout/invoice/:invoiceId — Billing roles + Guest (own)
router.get('/invoice/:invoiceId',
    authenticate,
    getInvoice
);

module.exports = router;
