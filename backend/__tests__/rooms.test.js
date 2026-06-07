// =============================================================
// ROOM & BOOKING API TESTS
// Phase 6 — Instruction #26
// =============================================================
const request = require('supertest');
const app     = require('../src/server');

let guestToken;
let empToken;
let adminToken;

beforeAll(async () => {
    // Login as guest
    const g = await request(app).post('/api/auth/login').send({
        email: 'sophia.mensah@email.com', password: 'Password123!', userType: 'guest',
    });
    guestToken = g.body.data?.accessToken;

    // Login as receptionist
    const e = await request(app).post('/api/auth/login').send({
        email: 'alice.receptionist@grandhorizon.co.tz', password: 'Password123!', userType: 'employee',
    });
    empToken = e.body.data?.accessToken;

    // Login as admin
    const a = await request(app).post('/api/auth/login').send({
        email: 'david.admin@grandhorizon.co.tz', password: 'Password123!', userType: 'employee',
    });
    adminToken = a.body.data?.accessToken;
});

// ── Room Search ───────────────────────────────
describe('🛏️ Room Search API', () => {
    it('should return available rooms without auth', async () => {
        const res = await request(app)
            .get('/api/rooms/search')
            .query({ check_in_date: '2026-08-01', check_out_date: '2026-08-05' });
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(Array.isArray(res.body.data.rooms)).toBe(true);
    });

    it('should filter by room style', async () => {
        const res = await request(app)
            .get('/api/rooms/search')
            .query({
                check_in_date:  '2026-08-01',
                check_out_date: '2026-08-05',
                style:          'Deluxe',
            });
        expect(res.status).toBe(200);
        res.body.data.rooms.forEach(r => expect(r.style).toBe('Deluxe'));
    });

    it('should reject missing dates', async () => {
        const res = await request(app).get('/api/rooms/search');
        expect(res.status).toBe(400);
    });

    it('should get all rooms as receptionist', async () => {
        const res = await request(app)
            .get('/api/rooms')
            .set('Authorization', `Bearer ${empToken}`);
        expect(res.status).toBe(200);
        expect(res.body.data.rooms.length).toBeGreaterThan(0);
    });

    it('should reject guest accessing all rooms', async () => {
        const res = await request(app)
            .get('/api/rooms')
            .set('Authorization', `Bearer ${guestToken}`);
        expect(res.status).toBe(403);
    });
});

// ── Booking API ───────────────────────────────
describe('📅 Booking API', () => {
    let bookingId;

    it('should create a booking as guest', async () => {
        const res = await request(app)
            .post('/api/bookings')
            .set('Authorization', `Bearer ${guestToken}`)
            .send({
                room_id:        '10000000-0000-0000-0000-000000000002',
                check_in_date:  '2026-09-01',
                check_out_date: '2026-09-04',
                adults:         2,
            });
        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        bookingId = res.body.data.booking.booking_id;
        expect(bookingId).toBeDefined();
    });

    it('should get my bookings as guest', async () => {
        const res = await request(app)
            .get('/api/bookings/my')
            .set('Authorization', `Bearer ${guestToken}`);
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data.bookings)).toBe(true);
    });

    it('should reject booking without auth', async () => {
        const res = await request(app)
            .post('/api/bookings')
            .send({ room_id: '10000000-0000-0000-0000-000000000002', check_in_date: '2026-09-01', check_out_date: '2026-09-04' });
        expect(res.status).toBe(401);
    });

    it('should cancel a booking', async () => {
        if (!bookingId) return;
        const res = await request(app)
            .patch(`/api/bookings/${bookingId}/cancel`)
            .set('Authorization', `Bearer ${guestToken}`);
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it('should get all bookings as receptionist', async () => {
        const res = await request(app)
            .get('/api/bookings')
            .set('Authorization', `Bearer ${empToken}`);
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data.bookings)).toBe(true);
    });

    it('should reject guest accessing all bookings', async () => {
        const res = await request(app)
            .get('/api/bookings')
            .set('Authorization', `Bearer ${guestToken}`);
        expect(res.status).toBe(403);
    });
});
