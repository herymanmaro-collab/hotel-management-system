// =============================================================
// GUEST MANAGEMENT CONTROLLER
// Instruction #13 — Guest Management API
// =============================================================
const bcrypt = require('bcryptjs');
const pool   = require('../config/db');

// ─────────────────────────────────────────────
// GET ALL GUESTS
// GET /api/guests
// Accessible by: Receptionist, Manager, Admin
// ─────────────────────────────────────────────
const getAllGuests = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                g.guest_id, g.first_name, g.last_name, g.email,
                g.phone, g.address, g.id_type, g.id_number,
                g.is_active, g.created_at,
                COUNT(rb.booking_id)                              AS total_bookings,
                COUNT(CASE WHEN rb.status = 'Checked-In'  THEN 1 END) AS active_stays,
                COALESCE(SUM(rb.total_amount), 0)                 AS total_spent
            FROM guest g
            LEFT JOIN room_booking rb ON rb.guest_id = g.guest_id
            GROUP BY g.guest_id
            ORDER BY g.created_at DESC
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} guest(s) found.`,
            data: { guests: result.rows },
        });

    } catch (error) {
        console.error('Get all guests error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET SINGLE GUEST
// GET /api/guests/:id
// ─────────────────────────────────────────────
const getGuestById = async (req, res) => {
    const { id } = req.params;

    // Guests can only view their own profile
    if (req.user.userType === 'guest' && req.user.id !== id) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    try {
        const guestResult = await pool.query(`
            SELECT
                guest_id, first_name, last_name, email,
                phone, address, id_type, id_number,
                is_active, created_at, updated_at
            FROM guest WHERE guest_id = $1
        `, [id]);

        if (guestResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Guest not found.' });
        }

        // Fetch booking history
        const bookings = await pool.query(`
            SELECT
                rb.booking_id, rb.check_in_date, rb.check_out_date,
                rb.status, rb.total_amount, rb.adults, rb.children,
                r.room_number, r.style
            FROM room_booking rb
            JOIN room r ON r.room_id = rb.room_id
            WHERE rb.guest_id = $1
            ORDER BY rb.created_at DESC
        `, [id]);

        // Fetch feedback
        const feedback = await pool.query(`
            SELECT feedback_id, rating, comment, submitted_at
            FROM feedback WHERE guest_id = $1
            ORDER BY submitted_at DESC
        `, [id]);

        return res.status(200).json({
            success: true,
            data: {
                guest:    guestResult.rows[0],
                bookings: bookings.rows,
                feedback: feedback.rows,
            },
        });

    } catch (error) {
        console.error('Get guest error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// UPDATE GUEST PROFILE
// PUT /api/guests/:id
// Accessible by: Guest (own), Admin
// ─────────────────────────────────────────────
const updateGuest = async (req, res) => {
    const { id } = req.params;
    const {
        first_name, last_name, phone,
        address, id_type, id_number,
    } = req.body;

    // Guests can only update their own profile
    if (req.user.userType === 'guest' && req.user.id !== id) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    try {
        const result = await pool.query(`
            UPDATE guest
            SET first_name = COALESCE($1, first_name),
                last_name  = COALESCE($2, last_name),
                phone      = COALESCE($3, phone),
                address    = COALESCE($4, address),
                id_type    = COALESCE($5, id_type),
                id_number  = COALESCE($6, id_number)
            WHERE guest_id = $7
            RETURNING guest_id, first_name, last_name, email, phone, address
        `, [first_name, last_name, phone, address, id_type, id_number, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Guest not found.' });
        }

        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully.',
            data: { guest: result.rows[0] },
        });

    } catch (error) {
        console.error('Update guest error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// CHANGE PASSWORD
// PATCH /api/guests/:id/password
// Accessible by: Guest (own), Admin
// ─────────────────────────────────────────────
const changePassword = async (req, res) => {
    const { id } = req.params;
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
        return res.status(400).json({
            success: false,
            message: 'current_password and new_password are required.',
        });
    }

    if (new_password.length < 8) {
        return res.status(400).json({
            success: false,
            message: 'New password must be at least 8 characters.',
        });
    }

    // Guests can only change their own password
    if (req.user.userType === 'guest' && req.user.id !== id) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    try {
        const guestResult = await pool.query(
            'SELECT password_hash FROM guest WHERE guest_id = $1',
            [id]
        );

        if (guestResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Guest not found.' });
        }

        const isMatch = await bcrypt.compare(
            current_password,
            guestResult.rows[0].password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect.',
            });
        }

        const salt        = await bcrypt.genSalt(12);
        const newHash     = await bcrypt.hash(new_password, salt);

        await pool.query(
            'UPDATE guest SET password_hash = $1 WHERE guest_id = $2',
            [newHash, id]
        );

        return res.status(200).json({
            success: true,
            message: 'Password changed successfully.',
        });

    } catch (error) {
        console.error('Change password error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// DEACTIVATE GUEST ACCOUNT
// PATCH /api/guests/:id/deactivate
// Accessible by: Admin only
// ─────────────────────────────────────────────
const deactivateGuest = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(`
            UPDATE guest SET is_active = FALSE
            WHERE guest_id = $1
            RETURNING guest_id, first_name, last_name, is_active
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Guest not found.' });
        }

        return res.status(200).json({
            success: true,
            message: 'Guest account deactivated.',
            data: { guest: result.rows[0] },
        });

    } catch (error) {
        console.error('Deactivate guest error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// SUBMIT FEEDBACK
// POST /api/guests/feedback
// Accessible by: Guest
// ─────────────────────────────────────────────
const submitFeedback = async (req, res) => {
    const { booking_id, rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({
            success: false,
            message: 'Rating must be between 1 and 5.',
        });
    }

    try {
        // Verify booking belongs to guest
        if (booking_id) {
            const bookingCheck = await pool.query(
                'SELECT guest_id FROM room_booking WHERE booking_id = $1',
                [booking_id]
            );
            if (bookingCheck.rows.length === 0) {
                return res.status(404).json({ success: false, message: 'Booking not found.' });
            }
            if (bookingCheck.rows[0].guest_id !== req.user.id) {
                return res.status(403).json({ success: false, message: 'Access denied.' });
            }
        }

        const result = await pool.query(`
            INSERT INTO feedback (guest_id, booking_id, rating, comment)
            VALUES ($1,$2,$3,$4)
            RETURNING feedback_id, rating, comment, submitted_at
        `, [req.user.id, booking_id || null, rating, comment || null]);

        return res.status(201).json({
            success: true,
            message: 'Feedback submitted. Thank you!',
            data: { feedback: result.rows[0] },
        });

    } catch (error) {
        console.error('Submit feedback error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

module.exports = {
    getAllGuests,
    getGuestById,
    updateGuest,
    changePassword,
    deactivateGuest,
    submitFeedback,
};
