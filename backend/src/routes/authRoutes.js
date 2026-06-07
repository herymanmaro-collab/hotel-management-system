// =============================================================
// AUTH ROUTES
// Base: /api/auth
// =============================================================
const express    = require('express');
const router     = express.Router();
const {
    login,
    registerGuest,
    refreshToken,
    getMe,
} = require('../controllers/authController');

const authenticate = require('../middleware/authenticate');
const {
    validate,
    loginSchema,
    registerGuestSchema,
    refreshTokenSchema,
} = require('../validators/authValidators');

// POST /api/auth/login
router.post('/login',    validate(loginSchema),        login);

// POST /api/auth/register
router.post('/register', validate(registerGuestSchema), registerGuest);

// POST /api/auth/refresh
router.post('/refresh',  validate(refreshTokenSchema),  refreshToken);

// GET  /api/auth/me  (protected)
router.get('/me', authenticate, getMe);

module.exports = router;
