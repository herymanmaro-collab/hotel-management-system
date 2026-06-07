// =============================================================
// STAFF MANAGEMENT CONTROLLER
// Instruction #14 — Employee/Staff Management API
// Manager manages staff records
// Administrator manages system users
// =============================================================
const bcrypt = require('bcryptjs');
const pool   = require('../config/db');

// ─────────────────────────────────────────────
// GET ALL EMPLOYEES
// GET /api/staff
// Accessible by: Manager, Admin
// ─────────────────────────────────────────────
const getAllStaff = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                e.employee_id, e.first_name, e.last_name,
                e.email, e.phone, e.position,
                e.is_active, e.hired_at, e.created_at,
                h.name AS hotel_name
            FROM employee e
            JOIN hotel h ON h.hotel_id = e.hotel_id
            ORDER BY e.position, e.last_name
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} employee(s) found.`,
            data: { staff: result.rows },
        });

    } catch (error) {
        console.error('Get all staff error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET SINGLE EMPLOYEE
// GET /api/staff/:id
// ─────────────────────────────────────────────
const getStaffById = async (req, res) => {
    const { id } = req.params;

    // Employees can only see their own profile unless Manager/Admin
    if (
        req.user.userType === 'employee' &&
        !['Manager', 'Administrator'].includes(req.user.role) &&
        req.user.id !== id
    ) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    try {
        const result = await pool.query(`
            SELECT
                e.employee_id, e.first_name, e.last_name,
                e.email, e.phone, e.position,
                e.is_active, e.hired_at, e.created_at,
                h.name AS hotel_name
            FROM employee e
            JOIN hotel h ON h.hotel_id = e.hotel_id
            WHERE e.employee_id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Employee not found.' });
        }

        return res.status(200).json({
            success: true,
            data: { staff: result.rows[0] },
        });

    } catch (error) {
        console.error('Get staff error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// ADD NEW EMPLOYEE (Manager adds workers)
// POST /api/staff
// Accessible by: Manager, Admin
// ─────────────────────────────────────────────
const addStaff = async (req, res) => {
    const {
        first_name, last_name, email, phone,
        position, password, hired_at,
    } = req.body;

    if (!first_name || !last_name || !email || !position || !password) {
        return res.status(400).json({
            success: false,
            message: 'first_name, last_name, email, position, and password are required.',
        });
    }

    const validPositions = [
        'Receptionist', 'Manager', 'Housekeeper',
        'Administrator', 'Accountant', 'Maintenance', 'Cashier',
    ];

    if (!validPositions.includes(position)) {
        return res.status(400).json({
            success: false,
            message: `Invalid position. Must be one of: ${validPositions.join(', ')}`,
        });
    }

    // Only Admin can create Administrators
    if (position === 'Administrator' && req.user.role !== 'Administrator') {
        return res.status(403).json({
            success: false,
            message: 'Only Administrators can create other Administrators.',
        });
    }

    try {
        // Check email uniqueness
        const existing = await pool.query(
            'SELECT employee_id FROM employee WHERE email = $1',
            [email]
        );
        if (existing.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email already registered.',
            });
        }

        // Get hotel_id (use the first hotel)
        const hotelResult = await pool.query('SELECT hotel_id FROM hotel LIMIT 1');
        if (hotelResult.rows.length === 0) {
            return res.status(500).json({ success: false, message: 'No hotel found.' });
        }

        const salt         = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(password, salt);

        const result = await pool.query(`
            INSERT INTO employee
                (hotel_id, first_name, last_name, email, phone,
                 position, password_hash, hired_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
            RETURNING employee_id, first_name, last_name, email, position, hired_at
        `, [
            hotelResult.rows[0].hotel_id,
            first_name, last_name, email, phone || null,
            position, passwordHash,
            hired_at || new Date().toISOString().split('T')[0],
        ]);

        return res.status(201).json({
            success: true,
            message: `${position} account created successfully.`,
            data: { staff: result.rows[0] },
        });

    } catch (error) {
        console.error('Add staff error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// UPDATE EMPLOYEE
// PUT /api/staff/:id
// Accessible by: Manager, Admin
// ─────────────────────────────────────────────
const updateStaff = async (req, res) => {
    const { id } = req.params;
    const { first_name, last_name, phone, position, hired_at } = req.body;

    // Only Admin can change position to Administrator
    if (position === 'Administrator' && req.user.role !== 'Administrator') {
        return res.status(403).json({
            success: false,
            message: 'Only Administrators can assign Administrator role.',
        });
    }

    try {
        const result = await pool.query(`
            UPDATE employee
            SET first_name = COALESCE($1, first_name),
                last_name  = COALESCE($2, last_name),
                phone      = COALESCE($3, phone),
                position   = COALESCE($4, position),
                hired_at   = COALESCE($5, hired_at)
            WHERE employee_id = $6
            RETURNING employee_id, first_name, last_name, email, phone, position
        `, [first_name, last_name, phone, position, hired_at, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Employee not found.' });
        }

        return res.status(200).json({
            success: true,
            message: 'Employee updated successfully.',
            data: { staff: result.rows[0] },
        });

    } catch (error) {
        console.error('Update staff error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// DEACTIVATE / ACTIVATE EMPLOYEE
// PATCH /api/staff/:id/status
// Accessible by: Admin only
// ─────────────────────────────────────────────
const toggleStaffStatus = async (req, res) => {
    const { id }        = req.params;
    const { is_active } = req.body;

    if (typeof is_active !== 'boolean') {
        return res.status(400).json({
            success: false,
            message: 'is_active must be true or false.',
        });
    }

    try {
        const result = await pool.query(`
            UPDATE employee SET is_active = $1
            WHERE employee_id = $2
            RETURNING employee_id, first_name, last_name, position, is_active
        `, [is_active, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Employee not found.' });
        }

        const action = is_active ? 'activated' : 'deactivated';

        return res.status(200).json({
            success: true,
            message: `Employee account ${action}.`,
            data: { staff: result.rows[0] },
        });

    } catch (error) {
        console.error('Toggle staff status error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// RESET EMPLOYEE PASSWORD
// PATCH /api/staff/:id/reset-password
// Accessible by: Admin only
// ─────────────────────────────────────────────
const resetStaffPassword = async (req, res) => {
    const { id }           = req.params;
    const { new_password } = req.body;

    if (!new_password || new_password.length < 8) {
        return res.status(400).json({
            success: false,
            message: 'new_password must be at least 8 characters.',
        });
    }

    try {
        const salt        = await bcrypt.genSalt(12);
        const newHash     = await bcrypt.hash(new_password, salt);

        const result = await pool.query(`
            UPDATE employee SET password_hash = $1
            WHERE employee_id = $2
            RETURNING employee_id, first_name, last_name, email
        `, [newHash, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Employee not found.' });
        }

        return res.status(200).json({
            success: true,
            message: 'Password reset successfully.',
            data: { staff: result.rows[0] },
        });

    } catch (error) {
        console.error('Reset password error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

module.exports = {
    getAllStaff,
    getStaffById,
    addStaff,
    updateStaff,
    toggleStaffStatus,
    resetStaffPassword,
};
