// =============================================================
// MAINTENANCE CONTROLLER
// Instruction #10 — Maintenance Lifecycle
// Request → Assign → In Progress → Test → Repaired → Available
// =============================================================
const pool = require('../config/db');

// ─────────────────────────────────────────────
// GET ALL MAINTENANCE REQUESTS
// GET /api/maintenance
// Accessible by: Maintenance, Manager, Admin, Receptionist
// ─────────────────────────────────────────────
const getAllRequests = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                mr.*,
                r.room_number, r.style, r.status AS room_status,
                rep.first_name || ' ' || rep.last_name AS reported_by_name,
                ass.first_name || ' ' || ass.last_name AS assigned_to_name
            FROM maintenance_request mr
            JOIN room r ON r.room_id = mr.room_id
            LEFT JOIN employee rep ON rep.employee_id = mr.reported_by
            LEFT JOIN employee ass ON ass.employee_id = mr.assigned_to
            ORDER BY
                CASE mr.priority
                    WHEN 'Critical' THEN 1
                    WHEN 'High'     THEN 2
                    WHEN 'Medium'   THEN 3
                    WHEN 'Low'      THEN 4
                END,
                mr.requested_at DESC
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} maintenance request(s) found.`,
            data: { requests: result.rows },
        });

    } catch (error) {
        console.error('Get maintenance requests error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET MY ASSIGNED REQUESTS (Maintenance Staff)
// GET /api/maintenance/my
// ─────────────────────────────────────────────
const getMyRequests = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                mr.*,
                r.room_number, r.style, r.floor, r.status AS room_status
            FROM maintenance_request mr
            JOIN room r ON r.room_id = mr.room_id
            WHERE mr.assigned_to = $1
            ORDER BY
                CASE mr.priority
                    WHEN 'Critical' THEN 1
                    WHEN 'High'     THEN 2
                    WHEN 'Medium'   THEN 3
                    WHEN 'Low'      THEN 4
                END,
                mr.requested_at DESC
        `, [req.user.id]);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} request(s) assigned to you.`,
            data: { requests: result.rows },
        });

    } catch (error) {
        console.error('Get my requests error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET SINGLE REQUEST
// GET /api/maintenance/:id
// ─────────────────────────────────────────────
const getRequestById = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(`
            SELECT
                mr.*,
                r.room_number, r.style, r.status AS room_status,
                rep.first_name || ' ' || rep.last_name AS reported_by_name,
                ass.first_name || ' ' || ass.last_name AS assigned_to_name
            FROM maintenance_request mr
            JOIN room r ON r.room_id = mr.room_id
            LEFT JOIN employee rep ON rep.employee_id = mr.reported_by
            LEFT JOIN employee ass ON ass.employee_id = mr.assigned_to
            WHERE mr.request_id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Request not found.' });
        }

        return res.status(200).json({
            success: true,
            data: { request: result.rows[0] },
        });

    } catch (error) {
        console.error('Get request error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// CREATE MAINTENANCE REQUEST
// POST /api/maintenance
// Accessible by: Any Employee
// ─────────────────────────────────────────────
const createRequest = async (req, res) => {
    const { room_id, description, priority, assigned_to } = req.body;

    if (!room_id || !description) {
        return res.status(400).json({
            success: false,
            message: 'room_id and description are required.',
        });
    }

    const validPriorities = ['Low', 'Medium', 'High', 'Critical'];
    if (priority && !validPriorities.includes(priority)) {
        return res.status(400).json({
            success: false,
            message: `Invalid priority. Must be: ${validPriorities.join(', ')}`,
        });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Verify room exists
        const roomCheck = await client.query(
            'SELECT room_id, room_number FROM room WHERE room_id = $1',
            [room_id]
        );
        if (roomCheck.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ success: false, message: 'Room not found.' });
        }

        // Create request
        const result = await client.query(`
            INSERT INTO maintenance_request
                (room_id, reported_by, assigned_to, priority, status, description)
            VALUES ($1,$2,$3,$4,'Requested',$5)
            RETURNING *
        `, [
            room_id,
            req.user.id,
            assigned_to || null,
            priority    || 'Medium',
            description,
        ]);

        // Update room status to Under Maintenance
        await client.query(
            `UPDATE room SET status = 'Under Maintenance' WHERE room_id = $1`,
            [room_id]
        );

        await client.query('COMMIT');

        return res.status(201).json({
            success: true,
            message: 'Maintenance request created. Room marked as Under Maintenance.',
            data: { request: result.rows[0] },
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Create maintenance request error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    } finally {
        client.release();
    }
};

// ─────────────────────────────────────────────
// UPDATE MAINTENANCE STATUS
// PATCH /api/maintenance/:id/status
// Accessible by: Maintenance Staff, Manager, Admin
// Lifecycle: Requested → Assigned → In Progress → Tested → Repaired → Closed
// ─────────────────────────────────────────────
const updateRequestStatus = async (req, res) => {
    const { id } = req.params;
    const { status, resolution_notes } = req.body;

    const validStatuses = [
        'Requested', 'Assigned', 'In Progress',
        'Tested', 'Repaired', 'Closed',
    ];

    if (!validStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
        });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const requestResult = await client.query(
            'SELECT * FROM maintenance_request WHERE request_id = $1',
            [id]
        );

        if (requestResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ success: false, message: 'Request not found.' });
        }

        const request = requestResult.rows[0];

        // Set resolved_at if repaired or closed
        const resolvedAt = ['Repaired', 'Closed'].includes(status) ? 'NOW()' : 'NULL';

        await client.query(`
            UPDATE maintenance_request
            SET status           = $1,
                resolution_notes = COALESCE($2, resolution_notes),
                resolved_at      = ${resolvedAt}
            WHERE request_id = $3
        `, [status, resolution_notes || null, id]);

        // If Repaired → mark room Available
        if (status === 'Repaired') {
            await client.query(
                `UPDATE room SET status = 'Available' WHERE room_id = $1`,
                [request.room_id]
            );

            // Also update related housekeeping task if exists
            if (request.hk_id) {
                await client.query(
                    `UPDATE housekeeping SET status = 'Pending' WHERE hk_id = $1`,
                    [request.hk_id]
                );
            }
        }

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: `Maintenance request updated to "${status}".`,
            data: {
                request_id:       id,
                status,
                resolution_notes: resolution_notes || request.resolution_notes,
                room_available:   status === 'Repaired',
            },
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Update maintenance status error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    } finally {
        client.release();
    }
};

// ─────────────────────────────────────────────
// ASSIGN MAINTENANCE REQUEST
// PATCH /api/maintenance/:id/assign
// Accessible by: Manager, Admin
// ─────────────────────────────────────────────
const assignRequest = async (req, res) => {
    const { id }          = req.params;
    const { employee_id } = req.body;

    if (!employee_id) {
        return res.status(400).json({ success: false, message: 'employee_id is required.' });
    }

    try {
        const empCheck = await pool.query(
            `SELECT employee_id, first_name, last_name FROM employee
             WHERE employee_id = $1 AND position = 'Maintenance'`,
            [employee_id]
        );

        if (empCheck.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Employee not found or is not Maintenance Staff.',
            });
        }

        const result = await pool.query(`
            UPDATE maintenance_request
            SET assigned_to = $1, status = 'Assigned'
            WHERE request_id = $2
            RETURNING request_id, assigned_to, status
        `, [employee_id, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Request not found.' });
        }

        const emp = empCheck.rows[0];

        return res.status(200).json({
            success: true,
            message: `Request assigned to ${emp.first_name} ${emp.last_name}.`,
            data: { request: result.rows[0] },
        });

    } catch (error) {
        console.error('Assign request error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

module.exports = {
    getAllRequests,
    getMyRequests,
    getRequestById,
    createRequest,
    updateRequestStatus,
    assignRequest,
};
