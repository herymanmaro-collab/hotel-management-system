// =============================================================
// NOTIFICATION JOB
// Phase 5 — Background Scheduler
// Runs every 60 seconds, dispatches pending notifications
// =============================================================
const pool                     = require('../config/db');
const { sendEmail, templates } = require('./emailService');

// ─────────────────────────────────────────────
// DISPATCH A SINGLE NOTIFICATION
// ─────────────────────────────────────────────
const dispatchNotification = async (notification) => {
    const { notification_id, type, subject, message, guest_email, guest_name } = notification;

    if (!guest_email) {
        // No email — mark as sent anyway (in-app only)
        await pool.query(
            `UPDATE notification SET is_sent = TRUE, sent_at = NOW() WHERE notification_id = $1`,
            [notification_id]
        );
        return;
    }

    let emailContent = { subject: subject || 'Notification from Grand Horizon Hotel', html: `<p>${message}</p>` };

    // Use rich template if available
    try {
        if (type === 'Booking Confirmed' && notification.booking_id) {
            const booking = await pool.query(`
                SELECT rb.*, r.room_number, r.style
                FROM room_booking rb
                JOIN room r ON r.room_id = rb.room_id
                WHERE rb.booking_id = $1
            `, [notification.booking_id]);

            if (booking.rows[0]) {
                const b = booking.rows[0];
                emailContent = templates.bookingConfirmed({
                    guestName:   guest_name,
                    roomNumber:  b.room_number,
                    style:       b.style,
                    checkIn:     b.check_in_date,
                    checkOut:    b.check_out_date,
                    totalAmount: b.total_amount || 0,
                    bookingId:   b.booking_id,
                });
            }
        } else if (type === 'Booking Cancelled') {
            emailContent = templates.bookingCancelled({
                guestName:  guest_name,
                roomNumber: 'N/A',
                bookingId:  notification.booking_id,
            });
        } else if (type === 'Payment Received' && notification.booking_id) {
            const payment = await pool.query(`
                SELECT p.*, i.invoice_id
                FROM payment p
                JOIN invoice i ON i.invoice_id = p.invoice_id
                JOIN room_booking rb ON rb.booking_id = i.booking_id
                WHERE rb.booking_id = $1
                ORDER BY p.payment_date DESC LIMIT 1
            `, [notification.booking_id]);

            if (payment.rows[0]) {
                const p = payment.rows[0];
                emailContent = templates.paymentReceived({
                    guestName:   guest_name,
                    amount:      p.amount,
                    method:      p.method,
                    invoiceId:   p.invoice_id,
                    paymentDate: p.payment_date,
                });
            }
        }
    } catch (err) {
        console.error('Template error:', err.message);
    }

    // Send email
    const result = await sendEmail({
        to:      guest_email,
        subject: emailContent.subject,
        html:    emailContent.html,
    });

    // Mark as sent regardless (avoid retry loops)
    await pool.query(
        `UPDATE notification SET is_sent = TRUE, sent_at = NOW() WHERE notification_id = $1`,
        [notification_id]
    );

    return result;
};

// ─────────────────────────────────────────────
// MAIN JOB — Process Pending Notifications
// ─────────────────────────────────────────────
const processNotifications = async () => {
    try {
        // Fetch up to 20 unsent notifications
        const result = await pool.query(`
            SELECT
                n.*,
                g.email AS guest_email,
                g.first_name || ' ' || g.last_name AS guest_name
            FROM notification n
            LEFT JOIN guest g ON g.guest_id = n.guest_id
            WHERE n.is_sent = FALSE
            ORDER BY n.created_at ASC
            LIMIT 20
        `);

        if (result.rows.length === 0) return;

        console.log(`📬 Processing ${result.rows.length} pending notification(s)…`);

        for (const notification of result.rows) {
            await dispatchNotification(notification);
        }

        console.log(`✅ Notification batch complete.`);

    } catch (error) {
        console.error('❌ Notification job error:', error.message);
    }
};

// ─────────────────────────────────────────────
// START SCHEDULER — runs every 60 seconds
// ─────────────────────────────────────────────
const startNotificationJob = () => {
    console.log('🔔 Notification scheduler started (60s interval)');
    // Run immediately on start
    processNotifications();
    // Then repeat every 60 seconds
    setInterval(processNotifications, 60 * 1000);
};

module.exports = { startNotificationJob, processNotifications };
