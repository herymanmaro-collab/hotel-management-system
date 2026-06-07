// =============================================================
// RBAC ACCESS CONTROL TESTS
// Phase 6 — Instruction #27
// Verifies each role can only access permitted endpoints
// =============================================================
const request = require('supertest');
const app     = require('../src/server');

let tokens = {};

beforeAll(async () => {
    const logins = [
        { key: 'guest',       email: 'carlos.diop@email.com',                   password: 'Password123!', userType: 'guest'    },
        { key: 'receptionist',email: 'alice.receptionist@grandhorizon.co.tz',   password: 'Password123!', userType: 'employee' },
        { key: 'manager',     email: 'brian.manager@grandhorizon.co.tz',        password: 'Password123!', userType: 'employee' },
        { key: 'housekeeper', email: 'clara.housekeeper@grandhorizon.co.tz',    password: 'Password123!', userType: 'employee' },
        { key: 'admin',       email: 'david.admin@grandhorizon.co.tz',          password: 'Password123!', userType: 'employee' },
        { key: 'accountant',  email: 'eva.accountant@grandhorizon.co.tz',       password: 'Password123!', userType: 'employee' },
        { key: 'maintenance', email: 'frank.maintenance@grandhorizon.co.tz',    password: 'Password123!', userType: 'employee' },
    ];

    for (const l of logins) {
        const res = await request(app).post('/api/auth/login').send({
            email: l.email, password: l.password, userType: l.userType,
        });
        tokens[l.key] = res.body.data?.accessToken;
    }
});

describe('🔒 RBAC — Role Access Control', () => {

    // ── Guest restrictions ────────────────────
    describe('Guest role', () => {
        it('✅ can search rooms (public)', async () => {
            const res = await request(app)
                .get('/api/rooms/search')
                .query({ check_in_date: '2026-10-01', check_out_date: '2026-10-05' });
            expect(res.status).toBe(200);
        });

        it('✅ can create booking', async () => {
            const res = await request(app)
                .post('/api/bookings')
                .set('Authorization', `Bearer ${tokens.guest}`)
                .send({ room_id: '10000000-0000-0000-0000-000000000002', check_in_date: '2026-10-10', check_out_date: '2026-10-13', adults: 1 });
            expect([201, 409]).toContain(res.status);
        });

        it('❌ cannot access all bookings', async () => {
            const res = await request(app)
                .get('/api/bookings')
                .set('Authorization', `Bearer ${tokens.guest}`);
            expect(res.status).toBe(403);
        });

        it('❌ cannot access all rooms list', async () => {
            const res = await request(app)
                .get('/api/rooms')
                .set('Authorization', `Bearer ${tokens.guest}`);
            expect(res.status).toBe(403);
        });

        it('❌ cannot access staff list', async () => {
            const res = await request(app)
                .get('/api/staff')
                .set('Authorization', `Bearer ${tokens.guest}`);
            expect(res.status).toBe(403);
        });

        it('❌ cannot access reports', async () => {
            const res = await request(app)
                .get('/api/reports/financial')
                .set('Authorization', `Bearer ${tokens.guest}`);
            expect(res.status).toBe(403);
        });
    });

    // ── Receptionist restrictions ─────────────
    describe('Receptionist role', () => {
        it('✅ can view all bookings', async () => {
            const res = await request(app)
                .get('/api/bookings')
                .set('Authorization', `Bearer ${tokens.receptionist}`);
            expect(res.status).toBe(200);
        });

        it('✅ can view all rooms', async () => {
            const res = await request(app)
                .get('/api/rooms')
                .set('Authorization', `Bearer ${tokens.receptionist}`);
            expect(res.status).toBe(200);
        });

        it('❌ cannot access staff management', async () => {
            const res = await request(app)
                .get('/api/staff')
                .set('Authorization', `Bearer ${tokens.receptionist}`);
            expect(res.status).toBe(403);
        });

        it('❌ cannot access financial reports', async () => {
            const res = await request(app)
                .get('/api/reports/financial')
                .set('Authorization', `Bearer ${tokens.receptionist}`);
            expect(res.status).toBe(403);
        });
    });

    // ── Housekeeper restrictions ──────────────
    describe('Housekeeper role', () => {
        it('✅ can view housekeeping tasks', async () => {
            const res = await request(app)
                .get('/api/housekeeping')
                .set('Authorization', `Bearer ${tokens.housekeeper}`);
            expect(res.status).toBe(200);
        });

        it('✅ can view own tasks', async () => {
            const res = await request(app)
                .get('/api/housekeeping/my')
                .set('Authorization', `Bearer ${tokens.housekeeper}`);
            expect(res.status).toBe(200);
        });

        it('❌ cannot access bookings', async () => {
            const res = await request(app)
                .get('/api/bookings')
                .set('Authorization', `Bearer ${tokens.housekeeper}`);
            expect(res.status).toBe(403);
        });

        it('❌ cannot add staff', async () => {
            const res = await request(app)
                .post('/api/staff')
                .set('Authorization', `Bearer ${tokens.housekeeper}`)
                .send({ first_name: 'Test', last_name: 'User', email: 'test@test.com', position: 'Cashier', password: 'Test1234!' });
            expect(res.status).toBe(403);
        });
    });

    // ── Admin access ──────────────────────────
    describe('Administrator role', () => {
        it('✅ can access all staff', async () => {
            const res = await request(app)
                .get('/api/staff')
                .set('Authorization', `Bearer ${tokens.admin}`);
            expect(res.status).toBe(200);
        });

        it('✅ can access all notifications', async () => {
            const res = await request(app)
                .get('/api/notifications')
                .set('Authorization', `Bearer ${tokens.admin}`);
            expect(res.status).toBe(200);
        });

        it('✅ can access financial reports', async () => {
            const res = await request(app)
                .get('/api/reports/financial')
                .set('Authorization', `Bearer ${tokens.admin}`);
            expect(res.status).toBe(200);
        });

        it('✅ can access occupancy reports', async () => {
            const res = await request(app)
                .get('/api/reports/occupancy')
                .set('Authorization', `Bearer ${tokens.admin}`);
            expect(res.status).toBe(200);
        });
    });

    // ── Accountant access ─────────────────────
    describe('Accountant role', () => {
        it('✅ can access financial reports', async () => {
            const res = await request(app)
                .get('/api/reports/financial')
                .set('Authorization', `Bearer ${tokens.accountant}`);
            expect(res.status).toBe(200);
        });

        it('❌ cannot access staff management', async () => {
            const res = await request(app)
                .get('/api/staff')
                .set('Authorization', `Bearer ${tokens.accountant}`);
            expect(res.status).toBe(403);
        });
    });

    // ── No token ──────────────────────────────
    describe('Unauthenticated access', () => {
        it('❌ cannot access protected routes without token', async () => {
            const routes = ['/api/bookings', '/api/staff', '/api/housekeeping', '/api/notifications'];
            for (const route of routes) {
                const res = await request(app).get(route);
                expect(res.status).toBe(401);
            }
        });
    });
});
