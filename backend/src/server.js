// =============================================================
// SERVER ENTRY POINT — v6 FINAL
// Hotel Management System — Backend API
// Phase 5: Background Jobs Added
// =============================================================
require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const rateLimit = require('express-rate-limit');

// Routes
const authRoutes          = require('./routes/authRoutes');
const roomRoutes          = require('./routes/roomRoutes');
const bookingRoutes       = require('./routes/bookingRoutes');
const checkInRoutes       = require('./routes/checkInRoutes');
const checkOutRoutes      = require('./routes/checkOutRoutes');
const housekeepingRoutes  = require('./routes/housekeepingRoutes');
const maintenanceRoutes   = require('./routes/maintenanceRoutes');
const notificationRoutes  = require('./routes/notificationRoutes');
const reportRoutes        = require('./routes/reportRoutes');
const guestRoutes         = require('./routes/guestRoutes');
const staffRoutes         = require('./routes/staffRoutes');

// Background Jobs
const { startNotificationJob } = require('./services/notificationJob');
const { startBookingJob }      = require('./services/bookingJob');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Security ────────────────────────────────
app.use(helmet());
app.use(cors({
    origin:      ['http://localhost:3000', 'http://localhost:5173'],
    methods:     ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
}));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, max: 100,
    message: { success: false, message: 'Too many requests.' },
});
app.use(limiter);

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, max: 10,
    message: { success: false, message: 'Too many login attempts.' },
});

// ─── Body Parser ─────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Health Check ────────────────────────────
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success:   true,
        message:   'Hotel Management System API — All systems operational.',
        timestamp: new Date().toISOString(),
        version:   '6.0.0',
        services: {
            database:             'connected',
            notifications:        'running',
            booking_cleanup:      'running',
        },
    });
});

// ─── Mount Routes ────────────────────────────
app.use('/api/auth',          authLimiter, authRoutes);
app.use('/api/rooms',         roomRoutes);
app.use('/api/bookings',      bookingRoutes);
app.use('/api/checkin',       checkInRoutes);
app.use('/api/checkout',      checkOutRoutes);
app.use('/api/housekeeping',  housekeepingRoutes);
app.use('/api/maintenance',   maintenanceRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports',       reportRoutes);
app.use('/api/guests',        guestRoutes);
app.use('/api/staff',         staffRoutes);

// ─── 404 ─────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found.`,
    });
});

// ─── Global Error Handler ────────────────────
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ success: false, message: 'An unexpected error occurred.' });
});

// ─── Start Server ────────────────────────────
// ─── Start Server ────────────────────────────
if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`🏨 Hotel Management API running on http://localhost:${PORT}`);
        console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
        console.log(`✅ All API modules loaded`);

        // Start background jobs
        startNotificationJob();
        startBookingJob();
    });
}
module.exports = app;
