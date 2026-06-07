// =============================================================
// HOUSEKEEPING CONTROLLER
// Instruction #9 — Housekeeping Lifecycle
// Room Clearing → Inspect → Clean → Update Log
// If maintenance needed → Create Maintenance Request
// =============================================================
const pool = require('../config/db');

// ─────────────────────────────────────────────
// GET ALL HOUSEKEEPING TASKS
// GET /api/housekeeping
// Accessible by: Housekeeper, Receptionist, Manager, Admin
// ─────────────────────────────────────────────
const getAllTasks = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                hk.*,
                r.room_number, r.style, r.status AS room_status,
                e.first_name || ' ' || e.last_name AS assigned_to_name
            FROM housekeeping hk
            JOIN room r ON r.room_id = hk.room_id
            LEFT JOIN employee e ON e.employee_id = hk.assigned_to
            ORDER BY
                CASE hk.status
                    WHEN 'Pending'              THEN 1
                    WHEN 'In Progress'          THEN 2
                    WHEN 'Maintenance Required' THEN 3
                    WHEN 'Cleaned'              THEN 4
                    WHEN 'Inspected'            THEN 5
                END,
                hk.scheduled_date ASC
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} housekeeping task(s) found.`,
            data: { tasks: result.rows },
        });

    } catch (error) {
        console.error('Get housekeeping tasks error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET MY TASKS (Housekeeper sees own tasks)
// GET /api/housekeeping/my
// ─────────────────────────────────────────────
const getMyTasks = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                hk.*,
                r.room_number, r.style, r.floor, r.status AS room_status
            FROM housekeeping hk
            JOIN room r ON r.room_id = hk.room_id
            WHERE hk.assigned_to = $1
            ORDER BY hk.scheduled_date ASC, hk.status ASC
        `, [req.user.id]);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} task(s) assigned to you.`,
            data: { tasks: result.rows },
        });

    } catch (error) {
        console.error('Get my tasks error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET SINGLE TASK
// GET /api/housekeeping/:id
// ─────────────────────────────────────────────
const getTaskById = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(`
            SELECT
                hk.*,
                r.room_number, r.style, r.floor, r.status AS room_status,
                e.first_name || ' ' || e.last_name AS assigned_to_name
            FROM housekeeping hk
            JOIN room r ON r.room_id = hk.room_id
            LEFT JOIN employee e ON e.employee_id = hk.assigned_to
            WHERE hk.hk_id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Task not found.' });
        }

        return res.status(200).json({
            success: true,
            data: { task: result.rows[0] },
        });

    } catch (error) {
        console.error('Get task error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// CREATE HOUSEKEEPING TASK
// POST /api/housekeeping
// Accessible by: Receptionist, Manager, Admin
// ─────────────────────────────────────────────
const createTask = async (req, res) => {
    const { room_id, assigned_to, notes, scheduled_date } = req.body;

    if (!room_id) {
        return res.status(400).json({ success: false, message: 'room_id is required.' });
    }

    try {
        // Verify room exists
        const roomCheck = await pool.query(
            'SELECT room_id, room_number FROM room WHERE room_id = $1',
            [room_id]
        );
        if (roomCheck.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Room not found.' });
        }

        const result = await pool.query(`
            INSERT INTO housekeeping
                (room_id, assigned_to, status, notes, scheduled_date)
            VALUES ($1,$2,'Pending',$3,$4)
            RETURNING *
        `, [
            room_id,
            assigned_to || null,
            notes       || null,
            scheduled_date || new Date().toISOString().split('T')[0],
        ]);

        return res.status(201).json({
            success: true,
            message: 'Housekeeping task created.',
            data: { task: result.rows[0] },
        });

    } catch (error) {
        console.error('Create task error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// UPDATE HOUSEKEEPING STATUS
// PATCH /api/housekeeping/:id/status
// Accessible by: Housekeeper, Manager, Admin
// Lifecycle: Pending → In Progress → Cleaned → Inspected
//            Any stage → Maintenance Required
// ─────────────────────────────────────────────
const updateTaskStatus = async (req, res) => {
    const { id }     = req.params;
    const { status, notes } = req.body;

    const validStatuses = [
        'Pending', 'In Progress', 'Cleaned',
        'Inspected', 'Maintenance Required',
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

        // Fetch task
        const taskResult = await client.query(
            'SELECT * FROM housekeeping WHERE hk_id = $1',
            [id]
        );

        if (taskResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ success: false, message: 'Task not found.' });
        }

        const task = taskResult.rows[0];

        // Update task
        const completedAt = ['Cleaned', 'Inspected'].includes(status) ? 'NOW()' : 'NULL';
        await client.query(`
            UPDATE housekeeping
            SET status       = $1,
                notes        = COALESCE($2, notes),
                completed_at = ${completedAt}
            WHERE hk_id = $3
        `, [status, notes || null, id]);

        // If Inspected → mark room Available
        if (status === 'Inspected') {
            await client.query(
                `UPDATE room SET status = 'Available' WHERE room_id = $1`,
                [task.room_id]
            );
        }

        // If Maintenance Required → auto-create maintenance request
        if (status === 'Maintenance Required') {
            await client.query(`
                INSERT INTO maintenance_request
                    (room_id, reported_by, hk_id, priority, status, description)
                VALUES ($1,$2,$3,'Medium','Requested',$4)
            `, [
                task.room_id,
                req.user.id,
                id,
                notes || 'Maintenance required — flagged during housekeeping inspection.',
            ]);

            // Update room status to Under Maintenance
            await client.query(
                `UPDATE room SET status = 'Under Maintenance' WHERE room_id = $1`,
                [task.room_id]
            );
        }

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: `Housekeeping task updated to "${status}".`,
            data: {
                hk_id:    id,
                status,
                notes:    notes || task.notes,
                room_id:  task.room_id,
                auto_maintenance_created: status === 'Maintenance Required',
            },
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Update task status error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    } finally {
        client.release();
    }
};

// ─────────────────────────────────────────────
// ASSIGN TASK TO HOUSEKEEPER
// PATCH /api/housekeeping/:id/assign
// Accessible by: Manager, Admin
// ─────────────────────────────────────────────
const assignTask = async (req, res) => {
    const { id }          = req.params;
    const { employee_id } = req.body;

    if (!employee_id) {
        return res.status(400).json({ success: false, message: 'employee_id is required.' });
    }

    try {
        // Verify employee is a housekeeper
        const empCheck = await pool.query(
            `SELECT employee_id, first_name, last_name FROM employee
             WHERE employee_id = $1 AND position = 'Housekeeper'`,
            [employee_id]
        );

        if (empCheck.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Employee not found or is not a Housekeeper.',
            });
        }

        const result = await pool.query(`
            UPDATE housekeeping
            SET assigned_to = $1, status = 'In Progress'
            WHERE hk_id = $2
            RETURNING hk_id, assigned_to, status
        `, [employee_id, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Task not found.' });
        }

        const emp = empCheck.rows[0];

        return res.status(200).json({
            success: true,
            message: `Task assigned to ${emp.first_name} ${emp.last_name}.`,
            data: { task: result.rows[0] },
        });

    } catch (error) {
        console.error('Assign task error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

module.exports = {
    getAllTasks,
    getMyTasks,
    getTaskById,
    createTask,
    updateTaskStatus,
    assignTask,
};
