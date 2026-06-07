// =============================================================
// BOOKING CONTROLLER
// Instruction #6 — Full Booking Lifecycle
// Search → Select → Create → Confirm → Notification
// =============================================================
const pool = require('../config/db');

// ─────────────────────────────────────────────
// CREATE BOOKING
// POST /api/bookings
// Accessible by: Guest (self), Receptionist (for guest)
// ─────────────────────────────────────────────
const createBooking = async (req, res) => {
    const {
        room_id,
        check_in_date,
        check_out_date,
        adults,
        children,
        special_requests,
        guest_id: bodyGuestId, // receptionist can pass guest_id
    } = req.body;

    // Determine guest_id
    const guestId = req.user.userType === 'guest'
        ? req.user.id
        : bodyGuestId;

    if (!guestId) {
        return res.status(400).json({
            success: false,
            message: 'guest_id is required when booking on behalf of a guest.',
        });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // STEP 1: Check room exists and is bookable
        const roomResult = await client.query(
            `SELECT room_id, room_number, style, status, price_per_night, capacity
             FROM room WHERE room_id = $1`,
            [room_id]
        );

        if (roomResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                message: 'Room not found.',
            });
        }

        const room = roomResult.rows[0];

        if (room.status === 'Under Maintenance') {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `Room ${room.room_number} is currently under maintenance and cannot be booked.`,
            });
        }

        // STEP 2: Check room availability (no overlapping bookings)
        const overlapResult = await client.query(
            `SELECT booking_id FROM room_booking
             WHERE room_id = $1
               AND status NOT IN ('Cancelled', 'Checked-Out', 'No-Show')
               AND check_in_date  < $3::DATE
               AND check_out_date > $2::DATE`,
            [room_id, check_in_date, check_out_date]
        );

        if (overlapResult.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.status(409).json({
                success: false,
                message: `Room ${room.room_number} is not available for the selected dates. Please choose different dates or another room.`,
            });
        }

        // STEP 3: Calculate total amount
        const nights = Math.ceil(
            (new Date(check_out_date) - new Date(check_in_date)) / (1000 * 60 * 60 * 24)
        );
        const totalAmount = nights * parseFloat(room.price_per_night);

        // STEP 4: Create booking
        const createdByEmpId = req.user.userType === 'employee' ? req.user.id : null;

        const bookingResult = await client.query(
            `INSERT INTO room_booking
                (guest_id, room_id, created_by_emp_id, check_in_date, check_out_date,
                 status, adults, children, special_requests, total_amount)
             VALUES ($1,$2,$3,$4,$5,'Confirmed',$6,$7,$8,$9)
             RETURNING *`,
            [
                guestId, room_id, createdByEmpId,
                check_in_date, check_out_date,
                adults || 1, children || 0,
                special_requests || null,
                totalAmount,
            ]
        );

        const booking = bookingResult.rows[0];

        // STEP 5: Update room status to Reserved
        await client.query(
            `UPDATE room SET status = 'Reserved' WHERE room_id = $1`,
            [room_id]
        );

        // STEP 6: Send booking confirmation notification
        await client.query(
            `INSERT INTO notification
                (booking_id, guest_id, type, channel, subject, message, is_sent)
             VALUES ($1,$2,'Booking Confirmed','Email',$3,$4,TRUE)`,
            [
                booking.booking_id,
                guestId,
                'Your booking is confirmed — Grand Horizon Hotel',
                `Dear Guest, your booking for Room ${room.room_number} (${room.style}) ` +
                `from ${check_in_date} to ${check_out_date} is confirmed. ` +
                `Total amount: $${totalAmount.toFixed(2)} for ${nights} night(s). ` +
                `We look forward to welcoming you!`,
            ]
        );

        await client.query('COMMIT');

        return res.status(201).json({
            success: true,
            message: 'Booking created successfully. Confirmation sent.',
            data: {
                booking: {
                    ...booking,
                    room_number:    room.room_number,
                    style:          room.style,
                    price_per_night: room.price_per_night,
                    nights,
                    total_amount:   totalAmount,
                },
            },
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Create booking error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    } finally {
        client.release();
    }
};

// ─────────────────────────────────────────────
// GET ALL BOOKINGS (Receptionist/Admin)
// GET /api/bookings
// ─────────────────────────────────────────────
const getAllBookings = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                rb.*,
                g.first_name || ' ' || g.last_name AS guest_name,
                g.email                             AS guest_email,
                g.phone                             AS guest_phone,
                r.room_number,
                r.style,
                r.price_per_night,
                e.first_name || ' ' || e.last_name AS created_by
            FROM room_booking rb
            JOIN guest    g ON g.guest_id = rb.guest_id
            JOIN room     r ON r.room_id  = rb.room_id
            LEFT JOIN employee e ON e.employee_id = rb.created_by_emp_id
            ORDER BY rb.created_at DESC
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} booking(s) found.`,
            data: { bookings: result.rows },
        });

    } catch (error) {
        console.error('Get all bookings error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET MY BOOKINGS (Guest)
// GET /api/bookings/my
// ─────────────────────────────────────────────
const getMyBookings = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                rb.*,
                r.room_number,
                r.style,
                r.price_per_night,
                r.description
            FROM room_booking rb
            JOIN room r ON r.room_id = rb.room_id
            WHERE rb.guest_id = $1
            ORDER BY rb.created_at DESC
        `, [req.user.id]);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} booking(s) found.`,
            data: { bookings: result.rows },
        });

    } catch (error) {
        console.error('Get my bookings error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET SINGLE BOOKING
// GET /api/bookings/:id
// ─────────────────────────────────────────────
const getBookingById = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(`
            SELECT
                rb.*,
                g.first_name || ' ' || g.last_name AS guest_name,
                g.email AS guest_email,
                g.phone AS guest_phone,
                r.room_number, r.style, r.price_per_night, r.description,
                e.first_name || ' ' || e.last_name AS created_by
            FROM room_booking rb
            JOIN guest    g ON g.guest_id = rb.guest_id
            JOIN room     r ON r.room_id  = rb.room_id
            LEFT JOIN employee e ON e.employee_id = rb.created_by_emp_id
            WHERE rb.booking_id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Booking not found.' });
        }

        const booking = result.rows[0];

        // Guests can only see their own bookings
        if (req.user.userType === 'guest' && booking.guest_id !== req.user.id) {
            return res.status(403).json({ success: false, message: 'Access denied.' });
        }

        return res.status(200).json({
            success: true,
            data: { booking },
        });

    } catch (error) {
        console.error('Get booking error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// CANCEL BOOKING
// PATCH /api/bookings/:id/cancel
// Accessible by: Guest (own booking), Receptionist, Admin
// ─────────────────────────────────────────────
const cancelBooking = async (req, res) => {
    const { id } = req.params;
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Fetch booking
        const bookingResult = await client.query(
            `SELECT * FROM room_booking WHERE booking_id = $1`,
            [id]
        );

        if (bookingResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ success: false, message: 'Booking not found.' });
        }

        const booking = bookingResult.rows[0];

        // Guest can only cancel their own booking
        if (req.user.userType === 'guest' && booking.guest_id !== req.user.id) {
            await client.query('ROLLBACK');
            return res.status(403).json({ success: false, message: 'Access denied.' });
        }

        // Can only cancel Pending or Confirmed bookings
        if (!['Pending', 'Confirmed'].includes(booking.status)) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `Cannot cancel a booking with status "${booking.status}".`,
            });
        }

        // Update booking status
        await client.query(
            `UPDATE room_booking SET status = 'Cancelled' WHERE booking_id = $1`,
            [id]
        );

        // Free up the room
        await client.query(
            `UPDATE room SET status = 'Available' WHERE room_id = $1`,
            [booking.room_id]
        );

        // Send cancellation notification
        await client.query(
            `INSERT INTO notification
                (booking_id, guest_id, type, channel, subject, message, is_sent)
             VALUES ($1,$2,'Booking Cancelled','Email',$3,$4,TRUE)`,
            [
                id,
                booking.guest_id,
                'Your booking has been cancelled — Grand Horizon Hotel',
                `Your booking (ID: ${id}) has been cancelled. We hope to host you in the future.`,
            ]
        );

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Booking cancelled successfully.',
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Cancel booking error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    } finally {
        client.release();
    }
};

module.exports = {
    createBooking,
    getAllBookings,
    getMyBookings,
    getBookingById,
    cancelBooking,
};
