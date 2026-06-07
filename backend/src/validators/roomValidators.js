const Joi = require('joi');

const roomSearchSchema = Joi.object({
    check_in_date:  Joi.date().iso().required(),
    check_out_date: Joi.date().iso().required(),
    style:     Joi.string().valid('Standard','Deluxe','Family','Business Suite').optional(),
    min_price: Joi.number().min(0).optional(),
    max_price: Joi.number().optional(),
    capacity:  Joi.number().integer().min(1).optional(),
});

const createBookingSchema = Joi.object({
    room_id:          Joi.string().uuid().required(),
    check_in_date:    Joi.date().iso().required(),
    check_out_date:   Joi.date().iso().required(),
    adults:           Joi.number().integer().min(1).max(10).default(1),
    children:         Joi.number().integer().min(0).max(10).default(0),
    special_requests: Joi.string().max(500).optional().allow(''),
    guest_id:         Joi.string().uuid().optional(),
});

const updateBookingStatusSchema = Joi.object({
    status: Joi.string()
        .valid('Confirmed','Cancelled','No-Show')
        .required(),
});

const validate = (schema) => (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    if (error) {
        const errors = error.details.map((d) => d.message);
        return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }
    next();
};

const validateQuery = (schema) => (req, res, next) => {
    const { error } = schema.validate(req.query, { abortEarly: false });
    if (error) {
        const errors = error.details.map((d) => d.message);
        return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }
    next();
};

module.exports = {
    validate,
    validateQuery,
    roomSearchSchema,
    createBookingSchema,
    updateBookingStatusSchema,
};