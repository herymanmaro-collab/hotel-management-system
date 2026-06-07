// =============================================================
// AUTHENTICATION MIDDLEWARE — Verify JWT Token
// =============================================================
const { verifyAccessToken } = require('../config/jwt');

const authenticate = (req, res, next) => {
    try {
        // Extract token from Authorization header
        const authHeader = req.headers['authorization'];
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided.',
            });
        }

        const token = authHeader.split(' ')[1];

        // Verify token
        const decoded = verifyAccessToken(token);

        // Attach user info to request
        req.user = {
            id:       decoded.id,
            email:    decoded.email,
            role:     decoded.role,
            userType: decoded.userType, // 'guest' or 'employee'
        };

        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired. Please login again.',
            });
        }
        return res.status(401).json({
            success: false,
            message: 'Invalid token.',
        });
    }
};

module.exports = authenticate;
