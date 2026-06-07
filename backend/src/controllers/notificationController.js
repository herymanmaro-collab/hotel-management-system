// =============================================================
// NOTIFICATIONS CONTROLLER
// Instruction #11 — Notifications & Alerts
// =============================================================
const pool = require('../config/db');

// ─────────────────────────────────────────────
// GET ALL NOTIFICATIONS (Admin/Manager)
// GET /api/notifications
// ─────────────────────────────────────────────
const getAllNotifications = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                n.*,
                g.first_name || ' ' || g.last_name AS guest_name,
                g.email AS guest_email,
                rb.check_in_date, rb.check_out_date
            FROM notification n
            LEFT JOIN guest        g  ON g.guest_id   = n.guest_id
            LEFT JOIN room_booking rb ON rb.booking_id = n.booking_id
            ORDER BY n.created_at DESC
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} notification(s) found.`,
            data: { notifications: result.rows },
        });

    } catch (error) {
        console.error('Get notifications error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET MY NOTIFICATIONS (Guest)
// GET /api/notifications/my
// ─────────────────────────────────────────────
const getMyNotifications = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                n.notification_id, n.type, n.channel,
                n.subject, n.message, n.is_sent, n.sent_at, n.created_at
            FROM notification n
            WHERE n.guest_id = $1
            ORDER BY n.created_at DESC
        `, [req.user.id]);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} notification(s) found.`,
            data: { notifications: result.rows },
        });

    } catch (error) {
        console.error('Get my notifications error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET PENDING (UNSENT) NOTIFICATIONS
// GET /api/notifications/pending
// Used by background job to dispatch unsent alerts
// ─────────────────────────────────────────────
const getPendingNotifications = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                n.*,
                g.email AS guest_email,
                g.phone AS guest_phone
            FROM notification n
            LEFT JOIN guest g ON g.guest_id = n.guest_id
            WHERE n.is_sent = FALSE
            ORDER BY n.created_at ASC
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} pending notification(s).`,
            data: { notifications: result.rows },
        });

    } catch (error) {
        console.error('Get pending notifications error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// SEND NOTIFICATION (Mark as Sent)
// PATCH /api/notifications/:id/send
// Accessible by: Admin, System
// ─────────────────────────────────────────────
const markAsSent = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(`
            UPDATE notification
            SET is_sent = TRUE, sent_at = NOW()
            WHERE notification_id = $1
            RETURNING notification_id, type, is_sent, sent_at
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Notification not found.' });
        }

        return res.status(200).json({
            success: true,
            message: 'Notification marked as sent.',
            data: { notification: result.rows[0] },
        });

    } catch (error) {
        console.error('Mark as sent error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// SEND BULK PENDING NOTIFICATIONS
// POST /api/notifications/dispatch
// Simulates dispatching all unsent notifications
// Accessible by: Admin
// ─────────────────────────────────────────────
const dispatchPending = async (req, res) => {
    try {
        const result = await pool.query(`
            UPDATE notification
            SET is_sent  = TRUE,
                sent_at  = NOW()
            WHERE is_sent = FALSE
            RETURNING notification_id, type, guest_id, sent_at
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} notification(s) dispatched successfully.`,
            data: { dispatched: result.rows },
        });

    } catch (error) {
        console.error('Dispatch notifications error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// CREATE MANUAL NOTIFICATION
// POST /api/notifications
// Accessible by: Admin, Manager
// ─────────────────────────────────────────────
const createNotification = async (req, res) => {
    const {
        guest_id, booking_id, type, channel,
        subject, message,
    } = req.body;

    if (!message || !type) {
        return res.status(400).json({
            success: false,
            message: 'type and message are required.',
        });
    }

    const validTypes = [
        'Booking Confirmed', 'Booking Cancelled', 'Check-In',
        'Check-Out', 'Payment Received', 'Housekeeping Alert',
        'Maintenance Alert', 'General',
    ];

    const validChannels = ['Email', 'SMS', 'In-App'];

    if (!validTypes.includes(type)) {
        return res.status(400).json({
            success: false,
            message: `Invalid type. Must be one of: ${validTypes.join(', ')}`,
        });
    }

    if (channel && !validChannels.includes(channel)) {
        return res.status(400).json({
            success: false,
            message: `Invalid channel. Must be one of: ${validChannels.join(', ')}`,
        });
    }

    try {
        const result = await pool.query(`
            INSERT INTO notification
                (guest_id, booking_id, type, channel, subject, message, is_sent)
            VALUES ($1,$2,$3,$4,$5,$6,FALSE)
            RETURNING *
        `, [
            guest_id   || null,
            booking_id || null,
            type,
            channel    || 'Email',
            subject    || null,
            message,
        ]);

        return res.status(201).json({
            success: true,
            message: 'Notification created and queued for sending.',
            data: { notification: result.rows[0] },
        });

    } catch (error) {
        console.error('Create notification error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

module.exports = {
    getAllNotifications,
    getMyNotifications,
    getPendingNotifications,
    markAsSent,
    dispatchPending,
    createNotification,
};
