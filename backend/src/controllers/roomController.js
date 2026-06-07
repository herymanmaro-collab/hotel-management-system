// =============================================================
// ROOM CONTROLLER
// Instruction #5 — Room Search API
// =============================================================
const pool = require('../config/db');

// ─────────────────────────────────────────────
// SEARCH AVAILABLE ROOMS
// GET /api/rooms/search?check_in_date=&check_out_date=&style=&min_price=&max_price=&capacity=
// Accessible by: Everyone (Guest, Receptionist, etc.)
// Uses composite index for sub-second response
// ─────────────────────────────────────────────
const searchRooms = async (req, res) => {
    const {
        check_in_date,
        check_out_date,
        style,
        min_price,
        max_price,
        capacity,
    } = req.query;

    try {
        // Build dynamic query with parameterized inputs (SQL injection safe)
        const params = [check_in_date, check_out_date];
        let   paramIndex = 3;

        let query = `
            SELECT
                r.room_id,
                r.room_number,
                r.style,
                r.status,
                r.price_per_night,
                r.floor,
                r.capacity,
                r.description,
                h.name        AS hotel_name,
                h.address     AS hotel_address,
                -- Calculate total price for the stay
                (r.price_per_night *
                    ($2::DATE - $1::DATE)) AS total_price,
                -- Calculate number of nights
                ($2::DATE - $1::DATE)      AS nights
            FROM room r
            JOIN hotel h ON h.hotel_id = r.hotel_id
            WHERE
                r.status NOT IN ('Under Maintenance', 'Occupied')
                AND r.room_id NOT IN (
                    -- Exclude rooms with overlapping bookings
                    SELECT rb.room_id
                    FROM room_booking rb
                    WHERE rb.status NOT IN ('Cancelled', 'Checked-Out', 'No-Show')
                      AND rb.check_in_date  < $2::DATE
                      AND rb.check_out_date > $1::DATE
                )
        `;

        // Optional filters
        if (style) {
            query += ` AND r.style = $${paramIndex}`;
            params.push(style);
            paramIndex++;
        }

        if (min_price) {
            query += ` AND r.price_per_night >= $${paramIndex}`;
            params.push(Number(min_price));
            paramIndex++;
        }

        if (max_price) {
            query += ` AND r.price_per_night <= $${paramIndex}`;
            params.push(Number(max_price));
            paramIndex++;
        }

        if (capacity) {
            query += ` AND r.capacity >= $${paramIndex}`;
            params.push(Number(capacity));
            paramIndex++;
        }

        query += ` ORDER BY r.style, r.price_per_night ASC`;

        const result = await pool.query(query, params);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} room(s) available.`,
            data: {
                search_criteria: {
                    check_in_date,
                    check_out_date,
                    nights: result.rows[0]?.nights || 0,
                    style:     style     || 'Any',
                    min_price: min_price || 'Any',
                    max_price: max_price || 'Any',
                    capacity:  capacity  || 'Any',
                },
                rooms: result.rows,
            },
        });

    } catch (error) {
        console.error('Room search error:', error);
        return res.status(500).json({
            success: false,
            message: 'Internal server error.',
        });
    }
};

// ─────────────────────────────────────────────
// GET ALL ROOMS (Receptionist/Admin view)
// GET /api/rooms
// ─────────────────────────────────────────────
const getAllRooms = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                r.room_id,
                r.room_number,
                r.style,
                r.status,
                r.price_per_night,
                r.floor,
                r.capacity,
                r.description,
                h.name AS hotel_name
            FROM room r
            JOIN hotel h ON h.hotel_id = r.hotel_id
            ORDER BY r.floor, r.room_number
        `);

        return res.status(200).json({
            success: true,
            message: `${result.rows.length} room(s) found.`,
            data: { rooms: result.rows },
        });

    } catch (error) {
        console.error('Get all rooms error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// GET SINGLE ROOM
// GET /api/rooms/:id
// ─────────────────────────────────────────────
const getRoomById = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(`
            SELECT
                r.*,
                h.name    AS hotel_name,
                h.address AS hotel_address,
                rk.key_id, rk.barcode, rk.is_active AS key_active
            FROM room r
            JOIN hotel h    ON h.hotel_id = r.hotel_id
            LEFT JOIN room_key rk ON rk.room_id = r.room_id
            WHERE r.room_id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Room not found.' });
        }

        return res.status(200).json({
            success: true,
            data: { room: result.rows[0] },
        });

    } catch (error) {
        console.error('Get room error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// ─────────────────────────────────────────────
// UPDATE ROOM STATUS (Receptionist/Admin)
// PATCH /api/rooms/:id/status
// ─────────────────────────────────────────────
const updateRoomStatus = async (req, res) => {
    const { id }     = req.params;
    const { status } = req.body;

    const validStatuses = ['Available', 'Occupied', 'Dirty', 'Under Maintenance', 'Reserved'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
        });
    }

    try {
        const result = await pool.query(
            `UPDATE room SET status = $1 WHERE room_id = $2
             RETURNING room_id, room_number, style, status`,
            [status, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Room not found.' });
        }

        return res.status(200).json({
            success: true,
            message: `Room status updated to "${status}".`,
            data: { room: result.rows[0] },
        });

    } catch (error) {
        console.error('Update room status error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

module.exports = {
    searchRooms,
    getAllRooms,
    getRoomById,
    updateRoomStatus,
};
