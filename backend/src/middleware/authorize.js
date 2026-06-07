// =============================================================
// RBAC MIDDLEWARE — Role-Based Access Control
// 8 Roles: Guest, Receptionist, Manager, Housekeeper,
//          Administrator, Accountant, Cashier, Maintenance
// =============================================================

// Role constants
const ROLES = {
    GUEST:          'Guest',
    RECEPTIONIST:   'Receptionist',
    MANAGER:        'Manager',
    HOUSEKEEPER:    'Housekeeper',
    ADMINISTRATOR:  'Administrator',
    ACCOUNTANT:     'Accountant',
    CASHIER:        'Cashier',
    MAINTENANCE:    'Maintenance',
};

/**
 * Authorize middleware factory
 * Usage: authorize('Receptionist', 'Manager')
 * Allows multiple roles to access the same route
 */
const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.',
            });
        }

        const userRole = req.user.role;

        if (!allowedRoles.includes(userRole)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Required role: ${allowedRoles.join(' or ')}. Your role: ${userRole}`,
            });
        }

        next();
    };
};

/**
 * Guest-only access
 */
const guestOnly = authorize(ROLES.GUEST);

/**
 * Employee-only access (any employee role)
 */
const employeeOnly = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required.',
        });
    }

    if (req.user.userType !== 'employee') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Employee access required.',
        });
    }

    next();
};

/**
 * Self or admin access
 * Allows users to access their own data or admins to access any
 */
const selfOrAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required.',
        });
    }

    const isAdmin = req.user.role === ROLES.ADMINISTRATOR;
    const isSelf  = req.user.id   === req.params.id;

    if (!isAdmin && !isSelf) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. You can only access your own data.',
        });
    }

    next();
};

module.exports = {
    ROLES,
    authorize,
    guestOnly,
    employeeOnly,
    selfOrAdmin,
};
