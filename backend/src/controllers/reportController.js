// =============================================================
// REPORTS CONTROLLER
// Instruction #12 — Reports API
// Occupancy, Financial, Housekeeping, Maintenance,
// Guest Activity, Staff Reports
// =============================================================
const pool = require('../config/db');

// ─────────────────────────────────────────────
// OCCUPANCY REPORT
// GET /api/reports/occupancy
// ─────────────────────────────────────────────
const occupancyReport = async (req, res) => {
    const { start_date, end_date } = req.query;

    try {
        // Overall room status summary
        const statusSummary = await pool.query(`
            SELECT
                status,
                COUNT(*) AS count,
                ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) AS percentage
            FROM room
            GROUP BY status
            ORDER BY count DESC
        `);

        // Bookings summary for date range
        const bookingSummary = await pool.query(`
            SELECT
                status,
                COUNT(*) AS count,
                COALESCE(SUM(total_amount), 0) AS total_revenue
            FROM room_booking
            WHERE ($1::DATE IS NULL OR check_in_date >= $1::DATE)
              AND ($2::DATE IS NULL OR check_out_date <= $2::DATE)
            GROUP BY status
        `, [start_date || null, end_date || null]);

        // Occupancy by room type
        const byRoomType = await pool.query(`
            SELECT
                r.style,
                COUNT(rb.booking_id) AS total_bookings,
                COUNT(CASE WHEN rb.status = 'Checked-Out' THEN 1 END) AS completed,
                COUNT(CASE WHEN rb.status = 'Cancelled'   THEN 1 END) AS cancelled,
                COALESCE(SUM(CASE WHEN rb.status = 'Checked-Out'
                    THEN rb.total_amount END), 0) AS revenue
            FROM room r
            LEFT JOIN room_booking rb ON rb.room_id = r.room_id
                AND ($1::DATE IS NULL OR rb.check_in_date >= $1::DATE)
                AND ($2::DATE IS NULL OR rb.check_out_date <= $2::DATE)
            GROUP BY r.style
            ORDER BY total_bookings DESC
        `, [start_date || null, end_date || null]);

        // Save report record
        const report = await pool.query(`
            INSERT INTO report (generated_by, report_type, title, parameters)
            VALUES ($1,'Occupancy','Occupancy Report',$2)
            RETURNING report_id, generated_at
        `, [
            req.user.id,
            JSON.stringify({ start_date, end_date }),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                report_id:      report.rows[0].report_id,
                generated_at:   report.rows[0].generated_at,
                period:         { start_date: start_date || 'All time', end_date: end_date || 'All time' },
                room_status:    statusSummary.rows,
                booking_summary: bookingSummary.rows,
                by_room_type:   byRoomType.rows,
            },
        });

    } catch (error) {
        console.error('Occupancy report error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// FINANCIAL REPORT
// GET /api/reports/financial
// ─────────────────────────────────────────────
const financialReport = async (req, res) => {
    const { start_date, end_date } = req.query;

    try {
        // Total revenue
        const revenue = await pool.query(`
            SELECT
                COUNT(p.payment_id)          AS total_payments,
                COALESCE(SUM(p.amount), 0)   AS total_revenue,
                COALESCE(AVG(p.amount), 0)   AS avg_payment,
                MAX(p.amount)                AS highest_payment
            FROM payment p
            WHERE p.status = 'Successful'
              AND ($1::DATE IS NULL OR p.payment_date::DATE >= $1::DATE)
              AND ($2::DATE IS NULL OR p.payment_date::DATE <= $2::DATE)
        `, [start_date || null, end_date || null]);

        // Revenue by payment method
        const byMethod = await pool.query(`
            SELECT
                method,
                COUNT(*)            AS count,
                SUM(amount)         AS total,
                ROUND(AVG(amount),2) AS average
            FROM payment
            WHERE status = 'Successful'
              AND ($1::DATE IS NULL OR payment_date::DATE >= $1::DATE)
              AND ($2::DATE IS NULL OR payment_date::DATE <= $2::DATE)
            GROUP BY method
            ORDER BY total DESC
        `, [start_date || null, end_date || null]);

        // Revenue by room type
        const byRoomType = await pool.query(`
            SELECT
                r.style,
                COUNT(p.payment_id)        AS payments,
                COALESCE(SUM(p.amount), 0) AS revenue
            FROM payment p
            JOIN invoice      i  ON i.invoice_id  = p.invoice_id
            JOIN room_booking rb ON rb.booking_id = i.booking_id
            JOIN room         r  ON r.room_id     = rb.room_id
            WHERE p.status = 'Successful'
              AND ($1::DATE IS NULL OR p.payment_date::DATE >= $1::DATE)
              AND ($2::DATE IS NULL OR p.payment_date::DATE <= $2::DATE)
            GROUP BY r.style
            ORDER BY revenue DESC
        `, [start_date || null, end_date || null]);

        // Outstanding invoices
        const outstanding = await pool.query(`
            SELECT COUNT(*) AS count, COALESCE(SUM(total_amount),0) AS total
            FROM invoice WHERE status IN ('Draft','Issued')
        `);

        // Save report
        const report = await pool.query(`
            INSERT INTO report (generated_by, report_type, title, parameters)
            VALUES ($1,'Financial','Financial Report',$2)
            RETURNING report_id, generated_at
        `, [req.user.id, JSON.stringify({ start_date, end_date })]);

        return res.status(200).json({
            success: true,
            data: {
                report_id:    report.rows[0].report_id,
                generated_at: report.rows[0].generated_at,
                period:       { start_date: start_date || 'All time', end_date: end_date || 'All time' },
                summary:      revenue.rows[0],
                by_method:    byMethod.rows,
                by_room_type: byRoomType.rows,
                outstanding:  outstanding.rows[0],
            },
        });

    } catch (error) {
        console.error('Financial report error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// HOUSEKEEPING REPORT
// GET /api/reports/housekeeping
// ─────────────────────────────────────────────
const housekeepingReport = async (req, res) => {
    try {
        const summary = await pool.query(`
            SELECT
                status,
                COUNT(*) AS count
            FROM housekeeping
            GROUP BY status
            ORDER BY count DESC
        `);

        const byStaff = await pool.query(`
            SELECT
                e.first_name || ' ' || e.last_name AS housekeeper,
                COUNT(hk.hk_id)  AS total_tasks,
                COUNT(CASE WHEN hk.status = 'Inspected' THEN 1 END) AS completed,
                COUNT(CASE WHEN hk.status = 'Pending'   THEN 1 END) AS pending
            FROM housekeeping hk
            JOIN employee e ON e.employee_id = hk.assigned_to
            GROUP BY e.employee_id, e.first_name, e.last_name
            ORDER BY total_tasks DESC
        `);

        const report = await pool.query(`
            INSERT INTO report (generated_by, report_type, title, parameters)
            VALUES ($1,'Housekeeping','Housekeeping Report','{}')
            RETURNING report_id, generated_at
        `, [req.user.id]);

        return res.status(200).json({
            success: true,
            data: {
                report_id:    report.rows[0].report_id,
                generated_at: report.rows[0].generated_at,
                summary:      summary.rows,
                by_staff:     byStaff.rows,
            },
        });

    } catch (error) {
        console.error('Housekeeping report error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// MAINTENANCE REPORT
// GET /api/reports/maintenance
// ─────────────────────────────────────────────
const maintenanceReport = async (req, res) => {
    try {
        const summary = await pool.query(`
            SELECT
                status,
                priority,
                COUNT(*) AS count
            FROM maintenance_request
            GROUP BY status, priority
            ORDER BY count DESC
        `);

        const byRoom = await pool.query(`
            SELECT
                r.room_number, r.style,
                COUNT(mr.request_id) AS total_requests,
                COUNT(CASE WHEN mr.status = 'Repaired' THEN 1 END) AS resolved
            FROM maintenance_request mr
            JOIN room r ON r.room_id = mr.room_id
            GROUP BY r.room_id, r.room_number, r.style
            ORDER BY total_requests DESC
        `);

        const report = await pool.query(`
            INSERT INTO report (generated_by, report_type, title, parameters)
            VALUES ($1,'Maintenance','Maintenance Report','{}')
            RETURNING report_id, generated_at
        `, [req.user.id]);

        return res.status(200).json({
            success: true,
            data: {
                report_id:    report.rows[0].report_id,
                generated_at: report.rows[0].generated_at,
                summary:      summary.rows,
                by_room:      byRoom.rows,
            },
        });

    } catch (error) {
        console.error('Maintenance report error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET ALL SAVED REPORTS
// GET /api/reports
// ─────────────────────────────────────────────
const getAllReports = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                r.*,
                e.first_name || ' ' || e.last_name AS generated_by_name
            FROM report r
            LEFT JOIN employee e ON e.employee_id = r.generated_by
            ORDER BY r.generated_at DESC
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} report(s) found.`,
            data: { reports: result.rows },
        });

    } catch (error) {
        console.error('Get reports error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

module.exports = {
    occupancyReport,
    financialReport,
    housekeepingReport,
    maintenanceReport,
    getAllReports,
};
