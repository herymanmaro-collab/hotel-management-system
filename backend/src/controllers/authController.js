// =============================================================
// AUTH CONTROLLER — Login, Register, Refresh, Logout
// =============================================================
const bcrypt    = require('bcryptjs');
const pool      = require('../config/db');
const {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
} = require('../config/jwt');

// ─────────────────────────────────────────────
// LOGIN — Guest or Employee
// POST /api/auth/login
// ─────────────────────────────────────────────
const login = async (req, res) => {
    const { email, password, userType } = req.body;

    try {
        let user   = null;
        let role   = null;

        if (userType === 'guest') {
            // Query guest table
            const result = await pool.query(
                `SELECT guest_id AS id, first_name, last_name, email, password_hash, is_active
                 FROM guest WHERE email = $1`,
                [email]
            );
            if (result.rows.length === 0) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid email or password.',
                });
            }
            user = result.rows[0];
            role = 'Guest';

        } else if (userType === 'employee') {
            // Query employee table
            const result = await pool.query(
                `SELECT employee_id AS id, first_name, last_name, email, password_hash, position, is_active
                 FROM employee WHERE email = $1`,
                [email]
            );
            if (result.rows.length === 0) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid email or password.',
                });
            }
            user = result.rows[0];
            role = user.position;
        }

        // Check account is active
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'Account is deactivated. Contact administrator.',
            });
        }

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.',
            });
        }

        // Build token payload
        const payload = {
            id:       user.id,
            email:    user.email,
            role,
            userType,
            name:     `${user.first_name} ${user.last_name}`,
        };

        const accessToken  = generateAccessToken(payload);
        const refreshToken = generateRefreshToken(payload);

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            data: {
                accessToken,
                refreshToken,
                user: {
                    id:       user.id,
                    name:     `${user.first_name} ${user.last_name}`,
                    email:    user.email,
                    role,
                    userType,
                },
            },
        });

    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            success: false,
            message: 'Internal server error.',
        });
    }
};

// ─────────────────────────────────────────────
// REGISTER GUEST
// POST /api/auth/register
// ─────────────────────────────────────────────
const registerGuest = async (req, res) => {
    const {
        first_name, last_name, email,
        phone, address, id_type, id_number, password,
    } = req.body;

    try {
        // Check if email already exists
        const existing = await pool.query(
            'SELECT guest_id FROM guest WHERE email = $1',
            [email]
        );
        if (existing.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email already registered.',
            });
        }

        // Hash password
        const salt         = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(password, salt);

        // Insert guest
        const result = await pool.query(
            `INSERT INTO guest
                (first_name, last_name, email, phone, address, id_type, id_number, password_hash)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
             RETURNING guest_id AS id, first_name, last_name, email`,
            [first_name, last_name, email, phone, address, id_type, id_number, passwordHash]
        );

        const newGuest = result.rows[0];

        // Generate tokens
        const payload = {
            id:       newGuest.id,
            email:    newGuest.email,
            role:     'Guest',
            userType: 'guest',
            name:     `${newGuest.first_name} ${newGuest.last_name}`,
        };

        const accessToken  = generateAccessToken(payload);
        const refreshToken = generateRefreshToken(payload);

        return res.status(201).json({
            success: true,
            message: 'Registration successful.',
            data: {
                accessToken,
                refreshToken,
                user: {
                    id:       newGuest.id,
                    name:     `${newGuest.first_name} ${newGuest.last_name}`,
                    email:    newGuest.email,
                    role:     'Guest',
                    userType: 'guest',
                },
            },
        });

    } catch (error) {
        console.error('Register error:', error);
        return res.status(500).json({
            success: false,
            message: 'Internal server error.',
        });
    }
};

// ─────────────────────────────────────────────
// REFRESH TOKEN
// POST /api/auth/refresh
// ─────────────────────────────────────────────
const refreshToken = (req, res) => {
    const { refreshToken: token } = req.body;

    try {
        const decoded = verifyRefreshToken(token);

        const payload = {
            id:       decoded.id,
            email:    decoded.email,
            role:     decoded.role,
            userType: decoded.userType,
            name:     decoded.name,
        };

        const newAccessToken  = generateAccessToken(payload);
        const newRefreshToken = generateRefreshToken(payload);

        return res.status(200).json({
            success: true,
            message: 'Token refreshed.',
            data: {
                accessToken:  newAccessToken,
                refreshToken: newRefreshToken,
            },
        });

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired refresh token.',
        });
    }
};

// ─────────────────────────────────────────────
// GET CURRENT USER
// GET /api/auth/me
// ─────────────────────────────────────────────
const getMe = (req, res) => {
    return res.status(200).json({
        success: true,
        data: {
            user: req.user,
        },
    });
};

module.exports = {
    login,
    registerGuest,
    refreshToken,
    getMe,
};
