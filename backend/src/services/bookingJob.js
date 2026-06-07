// =============================================================
// BOOKING CLEANUP JOB
// Phase 5 — Automated Background Tasks
// Runs every 24 hours:
// 1. Mark no-show bookings
// 2. Auto-schedule housekeeping for dirty rooms
// =============================================================
const pool = require('../config/db');

// ─────────────────────────────────────────────
// JOB 1 — Mark No-Show Bookings
// If check-in date passed and still Confirmed → No-Show
// ─────────────────────────────────────────────
const markNoShows = async () => {
    try {
        const result = await pool.query(`
            UPDATE room_booking
            SET status = 'No-Show'
            WHERE status = 'Confirmed'
              AND check_in_date < CURRENT_DATE
            RETURNING booking_id, guest_id, room_id
        `);

        if (result.rows.length > 0) {
            console.log(`🚫 Marked ${result.rows.length} booking(s) as No-Show`);

            // Free up rooms
            for (const booking of result.rows) {
                await pool.query(
                    `UPDATE room SET status = 'Available' WHERE room_id = $1`,
                    [booking.room_id]
                );

                // Send no-show notification
                await pool.query(`
                    INSERT INTO notification
                        (booking_id, guest_id, type, channel, subject, message, is_sent)
                    VALUES ($1,$2,'General','Email',
                        'Missed Check-In — Grand Horizon Hotel',
                        'Your booking was marked as No-Show as the check-in date has passed.',
                        FALSE)
                `, [booking.booking_id, booking.guest_id]);
            }
        }
    } catch (error) {
        console.error('No-show job error:', error.message);
    }
};

// ─────────────────────────────────────────────
// JOB 2 — Auto-Schedule Housekeeping
// For dirty rooms with no pending HK task
// ─────────────────────────────────────────────
const scheduleHousekeeping = async () => {
    try {
        const result = await pool.query(`
            INSERT INTO housekeeping (room_id, status, notes, scheduled_date)
            SELECT
                r.room_id,
                'Pending',
                'Auto-scheduled post-checkout cleaning',
                CURRENT_DATE
            FROM room r
            WHERE r.status = 'Dirty'
              AND NOT EXISTS (
                  SELECT 1 FROM housekeeping hk
                  WHERE hk.room_id = r.room_id
                    AND hk.status IN ('Pending', 'In Progress')
                    AND hk.scheduled_date = CURRENT_DATE
              )
            RETURNING room_id
        `);

        if (result.rows.length > 0) {
            console.log(`🧹 Auto-scheduled ${result.rows.length} housekeeping task(s)`);
        }
    } catch (error) {
        console.error('Housekeeping schedule job error:', error.message);
    }
};

// ─────────────────────────────────────────────
// JOB 3 — Auto-Checkout Overdue Stays
// If check-out date passed and still Checked-In
// ─────────────────────────────────────────────
const autoCheckoutOverdue = async () => {
    try {
        const result = await pool.query(`
            SELECT rb.booking_id, rb.room_id, rb.guest_id
            FROM room_booking rb
            WHERE rb.status = 'Checked-In'
              AND rb.check_out_date < CURRENT_DATE
        `);

        for (const booking of result.rows) {
            console.log(`⚠️  Overdue checkout detected: Booking ${booking.booking_id}`);

            // Send overdue alert notification
            await pool.query(`
                INSERT INTO notification
                    (booking_id, guest_id, type, channel, subject, message, is_sent)
                VALUES ($1,$2,'General','Email',
                    'Checkout Reminder — Grand Horizon Hotel',
                    'Your checkout date has passed. Please proceed to the front desk.',
                    FALSE)
            `, [booking.booking_id, booking.guest_id]);
        }

        if (result.rows.length > 0) {
            console.log(`⚠️  Sent ${result.rows.length} overdue checkout reminder(s)`);
        }
    } catch (error) {
        console.error('Auto-checkout job error:', error.message);
    }
};

// ─────────────────────────────────────────────
// RUN ALL JOBS
// ─────────────────────────────────────────────
const runAllJobs = async () => {
    console.log('⚙️  Running scheduled jobs…');
    await markNoShows();
    await scheduleHousekeeping();
    await autoCheckoutOverdue();
    console.log('⚙️  Scheduled jobs complete.');
};

// ─────────────────────────────────────────────
// START SCHEDULER — runs every 24 hours
// ─────────────────────────────────────────────
const startBookingJob = () => {
    console.log('📅 Booking cleanup scheduler started (24h interval)');
    runAllJobs(); // Run immediately
    setInterval(runAllJobs, 24 * 60 * 60 * 1000); // Every 24h
};

module.exports = { startBookingJob, runAllJobs };
