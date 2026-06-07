// =============================================================
// CHECK-IN CONTROLLER
// Instruction #7 — Check-In Lifecycle
// Guest Arrives → Verify Booking → Assign Key → Update Room
// =============================================================
const pool = require('../config/db');

// ─────────────────────────────────────────────
// CHECK-IN
// POST /api/checkin/:bookingId
// Accessible by: Receptionist, Administrator
// ─────────────────────────────────────────────
const checkIn = async (req, res) => {
    const { bookingId } = req.params;
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // STEP 1: Fetch and verify booking
        const bookingResult = await client.query(`
            SELECT
                rb.*,
                g.first_name || ' ' || g.last_name AS guest_name,
                g.email AS guest_email,
                g.phone AS guest_phone,
                r.room_number, r.style, r.status AS room_status
            FROM room_booking rb
            JOIN guest g ON g.guest_id = rb.guest_id
            JOIN room  r ON r.room_id  = rb.room_id
            WHERE rb.booking_id = $1
        `, [bookingId]);

        if (bookingResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                message: 'Booking not found.',
            });
        }

        const booking = bookingResult.rows[0];

        // STEP 2: Validate booking status
        if (booking.status !== 'Confirmed') {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `Cannot check in. Booking status is "${booking.status}". Only Confirmed bookings can be checked in.`,
            });
        }

        // STEP 3: Validate check-in date
        const today        = new Date();
        today.setHours(0, 0, 0, 0);
        const checkInDate  = new Date(booking.check_in_date);
        checkInDate.setHours(0, 0, 0, 0);

        if (checkInDate > today) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `Cannot check in before the scheduled date: ${booking.check_in_date}.`,
            });
        }

        // STEP 4: Assign room key (activate it)
        const keyResult = await client.query(`
            UPDATE room_key
            SET is_active  = TRUE,
                issued_at  = NOW(),
                deactivated_at = NULL
            WHERE room_id  = $1
            RETURNING key_id, barcode
        `, [booking.room_id]);

        if (keyResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(500).json({
                success: false,
                message: 'No room key found for this room. Contact administrator.',
            });
        }

        const roomKey = keyResult.rows[0];

        // STEP 5: Update room status to Occupied
        await client.query(
            `UPDATE room SET status = 'Occupied' WHERE room_id = $1`,
            [booking.room_id]
        );

        // STEP 6: Update booking status to Checked-In
        await client.query(
            `UPDATE room_booking SET status = 'Checked-In' WHERE booking_id = $1`,
            [bookingId]
        );

        // STEP 7: Log notification
        await client.query(`
            INSERT INTO notification
                (booking_id, guest_id, type, channel, subject, message, is_sent)
            VALUES ($1,$2,'Check-In','Email',$3,$4,TRUE)
        `, [
            bookingId,
            booking.guest_id,
            'Check-In Successful — Grand Horizon Hotel',
            `Dear ${booking.guest_name}, you have successfully checked into Room ${booking.room_number} (${booking.style}). Your room key barcode is: ${roomKey.barcode}. Enjoy your stay!`,
        ]);

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: `Check-in successful. Welcome, ${booking.guest_name}!`,
            data: {
                booking_id:   bookingId,
                guest_name:   booking.guest_name,
                guest_email:  booking.guest_email,
                room_number:  booking.room_number,
                style:        booking.style,
                check_in_date:  booking.check_in_date,
                check_out_date: booking.check_out_date,
                room_key: {
                    key_id:  roomKey.key_id,
                    barcode: roomKey.barcode,
                    status:  'Active',
                },
            },
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Check-in error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    } finally {
        client.release();
    }
};

module.exports = { checkIn };
