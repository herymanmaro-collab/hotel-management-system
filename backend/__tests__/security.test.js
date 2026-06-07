// =============================================================
// SECURITY TESTS
// Phase 6 — Instruction #28
// SQL Injection, XSS, Input validation hardening
// =============================================================
const request = require('supertest');
const app     = require('../src/server');

describe('🛡️ Security Tests', () => {

    // ── SQL Injection ─────────────────────────
    describe('SQL Injection Prevention', () => {
        it('should reject SQL injection in login email', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email:    "' OR '1'='1",
                    password: 'anything',
                    userType: 'guest',
                });
            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });

        it('should reject SQL injection in room search', async () => {
            const res = await request(app)
                .get('/api/rooms/search')
                .query({
                    check_in_date:  "2026-08-01; DROP TABLE room;--",
                    check_out_date: '2026-08-05',
                });
            expect(res.status).toBe(400);
        });

        it('should safely handle SQL chars in registration', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send({
                    first_name: "Test'; DROP TABLE guest;--",
                    last_name:  'User',
                    email:      `sql_test_${Date.now()}@test.com`,
                    password:   'Password123!',
                });
            // Should either succeed (sanitized) or reject — but NOT crash
            expect([201, 400]).toContain(res.status);
        });
    });

    // ── Input Validation ─────────────────────
    describe('Input Validation', () => {
        it('should reject invalid email format', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: 'not-an-email', password: 'Password123!', userType: 'guest' });
            expect(res.status).toBe(400);
            expect(res.body.errors).toBeDefined();
        });

        it('should reject short password on register', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send({
                    first_name: 'Test', last_name: 'User',
                    email: `short_${Date.now()}@test.com`,
                    password: '123',
                });
            expect(res.status).toBe(400);
        });

        it('should reject invalid UUID in booking', async () => {
            const login = await request(app).post('/api/auth/login').send({
                email: 'james.kariuki@email.com', password: 'Password123!', userType: 'guest',
            });
            const token = login.body.data?.accessToken;

            const res = await request(app)
                .post('/api/bookings')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    room_id:        'not-a-valid-uuid',
                    check_in_date:  '2026-08-01',
                    check_out_date: '2026-08-05',
                });
            expect(res.status).toBe(400);
        });

        it('should reject oversized request body', async () => {
            const largePayload = { data: 'x'.repeat(20000) };
            const res = await request(app)
                .post('/api/auth/login')
                .send(largePayload);
            expect([400, 413, 500]).toContain(res.status);
        });

        it('should reject invalid userType on login', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: 'test@test.com', password: 'pass', userType: 'superadmin' });
            expect(res.status).toBe(400);
        });
    });

    // ── Security Headers ──────────────────────
    describe('Security Headers (Helmet)', () => {
        it('should have X-Content-Type-Options header', async () => {
            const res = await request(app).get('/api/health');
            expect(res.headers['x-content-type-options']).toBe('nosniff');
        });

        it('should have X-Frame-Options header', async () => {
            const res = await request(app).get('/api/health');
            expect(res.headers['x-frame-options']).toBeDefined();
        });

        it('should not expose X-Powered-By header', async () => {
            const res = await request(app).get('/api/health');
            expect(res.headers['x-powered-by']).toBeUndefined();
        });
    });

    // ── JWT Security ──────────────────────────
    describe('JWT Security', () => {
        it('should reject tampered JWT token', async () => {
            const res = await request(app)
                .get('/api/auth/me')
                .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9.tampered.payload');
            expect(res.status).toBe(401);
        });

        it('should reject expired/malformed token', async () => {
            const res = await request(app)
                .get('/api/auth/me')
                .set('Authorization', 'Bearer not.a.real.token');
            expect(res.status).toBe(401);
        });

        it('should reject missing Bearer prefix', async () => {
            const res = await request(app)
                .get('/api/auth/me')
                .set('Authorization', 'justtoken');
            expect(res.status).toBe(401);
        });
    });

    // ── 404 Handling ──────────────────────────
    describe('404 & Error Handling', () => {
        it('should return 404 for unknown routes', async () => {
            const res = await request(app).get('/api/nonexistent');
            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
        });

        it('should return proper JSON error format', async () => {
            const res = await request(app).get('/api/nonexistent');
            expect(res.body).toHaveProperty('success');
            expect(res.body).toHaveProperty('message');
        });
    });
});
