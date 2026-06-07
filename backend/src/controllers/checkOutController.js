// =============================================================
// CHECK-OUT & BILLING CONTROLLER
// Instruction #8 — Check-Out & Billing Lifecycle
// Request → Calculate Charges → Generate Invoice →
// Select Payment → Process → Update Room → Deactivate Key
// =============================================================
const pool = require('../config/db');

// ─────────────────────────────────────────────
// CALCULATE CHARGES (Preview before checkout)
// GET /api/checkout/:bookingId/preview
// Accessible by: Receptionist, Accountant, Cashier
// ─────────────────────────────────────────────
const previewCharges = async (req, res) => {
    const { bookingId } = req.params;

    try {
        // Fetch booking with room details
        const bookingResult = await pool.query(`
            SELECT
                rb.*,
                g.first_name || ' ' || g.last_name AS guest_name,
                g.email AS guest_email,
                r.room_number, r.style, r.price_per_night
            FROM room_booking rb
            JOIN guest g ON g.guest_id = rb.guest_id
            JOIN room  r ON r.room_id  = rb.room_id
            WHERE rb.booking_id = $1
        `, [bookingId]);

        if (bookingResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Booking not found.' });
        }

        const booking = bookingResult.rows[0];

        if (booking.status !== 'Checked-In') {
            return res.status(400).json({
                success: false,
                message: `Cannot preview charges. Booking status is "${booking.status}". Only Checked-In bookings can be checked out.`,
            });
        }

        // Calculate room charges (nights)
        const nights = Math.ceil(
            (new Date(booking.check_out_date) - new Date(booking.check_in_date))
            / (1000 * 60 * 60 * 24)
        );
        const roomTotal = nights * parseFloat(booking.price_per_night);

        // Fetch extra room charges
        const chargesResult = await pool.query(`
            SELECT charge_id, description, amount, charged_at
            FROM room_charge
            WHERE booking_id = $1
            ORDER BY charged_at ASC
        `, [bookingId]);

        const extraCharges    = chargesResult.rows;
        const extraTotal      = extraCharges.reduce((sum, c) => sum + parseFloat(c.amount), 0);
        const subtotal        = roomTotal + extraTotal;
        const taxRate         = 0.12; // 12% tax
        const taxAmount       = subtotal * taxRate;
        const totalAmount     = subtotal + taxAmount;

        return res.status(200).json({
            success: true,
            data: {
                booking_id:    bookingId,
                guest_name:    booking.guest_name,
                guest_email:   booking.guest_email,
                room_number:   booking.room_number,
                style:         booking.style,
                check_in_date:  booking.check_in_date,
                check_out_date: booking.check_out_date,
                breakdown: {
                    nights,
                    price_per_night: parseFloat(booking.price_per_night),
                    room_total:      parseFloat(roomTotal.toFixed(2)),
                    extra_charges:   extraCharges,
                    extra_total:     parseFloat(extraTotal.toFixed(2)),
                    subtotal:        parseFloat(subtotal.toFixed(2)),
                    tax_rate:        `${taxRate * 100}%`,
                    tax_amount:      parseFloat(taxAmount.toFixed(2)),
                    total_amount:    parseFloat(totalAmount.toFixed(2)),
                },
                payment_methods: ['Credit Card', 'Check', 'Cash'],
            },
        });

    } catch (error) {
        console.error('Preview charges error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// PROCESS CHECK-OUT & PAYMENT
// POST /api/checkout/:bookingId
// Accessible by: Receptionist, Accountant, Cashier
// ─────────────────────────────────────────────
const checkOut = async (req, res) => {
    const { bookingId }      = req.params;
    const { payment_method, transaction_ref, notes } = req.body;

    // Validate payment method
    const validMethods = ['Credit Card', 'Check', 'Cash'];
    if (!validMethods.includes(payment_method)) {
        return res.status(400).json({
            success: false,
            message: `Invalid payment method. Must be one of: ${validMethods.join(', ')}`,
        });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // STEP 1: Fetch booking
        const bookingResult = await client.query(`
            SELECT
                rb.*,
                g.first_name || ' ' || g.last_name AS guest_name,
                g.email AS guest_email,
                r.room_number, r.style, r.price_per_night
            FROM room_booking rb
            JOIN guest g ON g.guest_id = rb.guest_id
            JOIN room  r ON r.room_id  = rb.room_id
            WHERE rb.booking_id = $1
        `, [bookingId]);

        if (bookingResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ success: false, message: 'Booking not found.' });
        }

        const booking = bookingResult.rows[0];

        if (booking.status !== 'Checked-In') {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `Cannot check out. Booking status is "${booking.status}".`,
            });
        }

        // STEP 2: Calculate all charges
        const nights    = Math.ceil(
            (new Date(booking.check_out_date) - new Date(booking.check_in_date))
            / (1000 * 60 * 60 * 24)
        );
        const roomTotal = nights * parseFloat(booking.price_per_night);

        const chargesResult = await client.query(
            `SELECT charge_id, description, amount FROM room_charge WHERE booking_id = $1`,
            [bookingId]
        );
        const extraCharges = chargesResult.rows;
        const extraTotal   = extraCharges.reduce((sum, c) => sum + parseFloat(c.amount), 0);
        const subtotal     = roomTotal + extraTotal;
        const taxAmount    = subtotal * 0.12;
        const totalAmount  = subtotal + taxAmount;

        // STEP 3: Generate Invoice
        const invoiceResult = await client.query(`
            INSERT INTO invoice
                (booking_id, issued_by_emp, subtotal, tax_amount, total_amount, status, issued_at)
            VALUES ($1,$2,$3,$4,$5,'Issued', NOW())
            RETURNING invoice_id
        `, [
            bookingId,
            req.user.id,
            subtotal.toFixed(2),
            taxAmount.toFixed(2),
            totalAmount.toFixed(2),
        ]);

        const invoiceId = invoiceResult.rows[0].invoice_id;

        // STEP 4: Insert invoice line items
        // Room charge line
        await client.query(`
            INSERT INTO invoice_item (invoice_id, description, quantity, unit_price)
            VALUES ($1,$2,$3,$4)
        `, [
            invoiceId,
            `Room ${booking.room_number} — ${booking.style} (${nights} night(s) @ $${booking.price_per_night}/night)`,
            nights,
            booking.price_per_night,
        ]);

        // Extra charges lines
        for (const charge of extraCharges) {
            await client.query(`
                INSERT INTO invoice_item (invoice_id, description, quantity, unit_price)
                VALUES ($1,$2,1,$3)
            `, [invoiceId, charge.description, charge.amount]);
        }

        // Tax line
        await client.query(`
            INSERT INTO invoice_item (invoice_id, description, quantity, unit_price)
            VALUES ($1,'Tax (12%)',1,$2)
        `, [invoiceId, taxAmount.toFixed(2)]);

        // STEP 5: Process Payment
        const paymentResult = await client.query(`
            INSERT INTO payment
                (invoice_id, processed_by, amount, method, status, transaction_ref, notes)
            VALUES ($1,$2,$3,$4,'Successful',$5,$6)
            RETURNING payment_id, amount, method, status, payment_date
        `, [
            invoiceId,
            req.user.id,
            totalAmount.toFixed(2),
            payment_method,
            transaction_ref || null,
            notes || null,
        ]);

        const payment = paymentResult.rows[0];

        // STEP 6: Update invoice status to Paid
        await client.query(
            `UPDATE invoice SET status = 'Paid' WHERE invoice_id = $1`,
            [invoiceId]
        );

        // STEP 7: Update booking status to Checked-Out
        await client.query(
            `UPDATE room_booking SET status = 'Checked-Out', total_amount = $1 WHERE booking_id = $2`,
            [totalAmount.toFixed(2), bookingId]
        );

        // STEP 8: Update room status to Dirty/Available
        await client.query(
            `UPDATE room SET status = 'Dirty' WHERE room_id = $1`,
            [booking.room_id]
        );

        // STEP 9: Deactivate room key
        await client.query(`
            UPDATE room_key
            SET is_active      = FALSE,
                deactivated_at = NOW()
            WHERE room_id = $1
        `, [booking.room_id]);

        // STEP 10: Create housekeeping task for the dirty room
        await client.query(`
            INSERT INTO housekeeping (room_id, status, notes, scheduled_date)
            VALUES ($1,'Pending','Post-checkout cleaning required', CURRENT_DATE)
        `, [booking.room_id]);

        // STEP 11: Send payment confirmation notification
        await client.query(`
            INSERT INTO notification
                (booking_id, guest_id, type, channel, subject, message, is_sent)
            VALUES ($1,$2,'Payment Received','Email',$3,$4,TRUE)
        `, [
            bookingId,
            booking.guest_id,
            'Payment Confirmed — Grand Horizon Hotel',
            `Dear ${booking.guest_name}, your payment of $${totalAmount.toFixed(2)} has been received via ${payment_method}. Invoice ID: ${invoiceId}. Thank you for staying with us!`,
        ]);

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Check-out and payment processed successfully.',
            data: {
                booking_id:    bookingId,
                guest_name:    booking.guest_name,
                invoice_id:    invoiceId,
                payment: {
                    payment_id:      payment.payment_id,
                    amount:          parseFloat(totalAmount.toFixed(2)),
                    method:          payment_method,
                    status:          'Successful',
                    transaction_ref: transaction_ref || null,
                    payment_date:    payment.payment_date,
                },
                breakdown: {
                    nights,
                    room_total:   parseFloat(roomTotal.toFixed(2)),
                    extra_total:  parseFloat(extraTotal.toFixed(2)),
                    subtotal:     parseFloat(subtotal.toFixed(2)),
                    tax_amount:   parseFloat(taxAmount.toFixed(2)),
                    total_amount: parseFloat(totalAmount.toFixed(2)),
                },
                room_status:  'Dirty — Housekeeping task created',
                key_status:   'Deactivated',
            },
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Check-out error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    } finally {
        client.release();
    }
};

// ─────────────────────────────────────────────
// GET INVOICE
// GET /api/checkout/invoice/:invoiceId
// Accessible by: Receptionist, Accountant, Cashier, Guest (own)
// ─────────────────────────────────────────────
const getInvoice = async (req, res) => {
    const { invoiceId } = req.params;

    try {
        const invoiceResult = await pool.query(`
            SELECT
                i.*,
                rb.check_in_date, rb.check_out_date,
                g.first_name || ' ' || g.last_name AS guest_name,
                g.email AS guest_email, g.phone AS guest_phone,
                r.room_number, r.style,
                e.first_name || ' ' || e.last_name AS issued_by_name
            FROM invoice i
            JOIN room_booking rb ON rb.booking_id = i.booking_id
            JOIN guest        g  ON g.guest_id    = rb.guest_id
            JOIN room         r  ON r.room_id     = rb.room_id
            LEFT JOIN employee e ON e.employee_id = i.issued_by_emp
            WHERE i.invoice_id = $1
        `, [invoiceId]);

        if (invoiceResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Invoice not found.' });
        }

        const invoice = invoiceResult.rows[0];

        // Guests can only view their own invoices
        if (req.user.userType === 'guest') {
            const ownerCheck = await pool.query(
                `SELECT guest_id FROM room_booking WHERE booking_id = $1`,
                [invoice.booking_id]
            );
            if (ownerCheck.rows[0]?.guest_id !== req.user.id) {
                return res.status(403).json({ success: false, message: 'Access denied.' });
            }
        }

        // Fetch line items
        const itemsResult = await pool.query(
            `SELECT * FROM invoice_item WHERE invoice_id = $1 ORDER BY item_id`,
            [invoiceId]
        );

        // Fetch payment
        const paymentResult = await pool.query(
            `SELECT payment_id, amount, method, status, transaction_ref, payment_date
             FROM payment WHERE invoice_id = $1`,
            [invoiceId]
        );

        return res.status(200).json({
            success: true,
            data: {
                invoice: {
                    ...invoice,
                    items:   itemsResult.rows,
                    payment: paymentResult.rows[0] || null,
                },
            },
        });

    } catch (error) {
        console.error('Get invoice error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

module.exports = { previewCharges, checkOut, getInvoice };
