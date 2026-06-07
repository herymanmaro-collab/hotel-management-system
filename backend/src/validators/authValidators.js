// =============================================================
// AUTH VALIDATORS — Joi Input Validation Schemas
// =============================================================
const Joi = require('joi');

const loginSchema = Joi.object({
    email:    Joi.string().email().required().messages({
        'string.email': 'Please provide a valid email address.',
        'any.required': 'Email is required.',
    }),
    password: Joi.string().min(6).required().messages({
        'string.min':   'Password must be at least 6 characters.',
        'any.required': 'Password is required.',
    }),
    userType: Joi.string().valid('guest', 'employee').required().messages({
        'any.only':    'userType must be guest or employee.',
        'any.required':'userType is required.',
    }),
});

const registerGuestSchema = Joi.object({
    first_name: Joi.string().min(2).max(80).required(),
    last_name:  Joi.string().min(2).max(80).required(),
    email:      Joi.string().email().required(),
    phone:      Joi.string().max(20).optional(),
    address:    Joi.string().optional(),
    id_type:    Joi.string().optional(),
    id_number:  Joi.string().optional(),
    password:   Joi.string().min(8).required().messages({
        'string.min': 'Password must be at least 8 characters.',
    }),
});

const refreshTokenSchema = Joi.object({
    refreshToken: Joi.string().required().messages({
        'any.required': 'Refresh token is required.',
    }),
});

/**
 * Validate middleware factory
 */
const validate = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body, { abortEarly: false });
        if (error) {
            const errors = error.details.map((d) => d.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed.',
                errors,
            });
        }
        next();
    };
};

module.exports = {
    validate,
    loginSchema,
    registerGuestSchema,
    refreshTokenSchema,
};
