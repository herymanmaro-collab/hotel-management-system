// =============================================================
// AUTH API TESTS
// Phase 6 — Instruction #26
// =============================================================
const request = require('supertest');
const app     = require('../src/server');

describe('🔐 Auth API', () => {

    // ── Register ──────────────────────────────
    describe('POST /api/auth/register', () => {
        it('should register a new guest', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send({
                    first_name: 'Test',
                    last_name:  'User',
                    email:      `test_${Date.now()}@test.com`,
                    password:   'Password123!',
                    phone:      '+255700000099',
                });
            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.accessToken).toBeDefined();
            expect(res.body.data.user.role).toBe('Guest');
        });

        it('should reject duplicate email', async () => {
            const email = `dup_${Date.now()}@test.com`;
            await request(app).post('/api/auth/register').send({
                first_name: 'Dup', last_name: 'User',
                email, password: 'Password123!',
            });
            const res = await request(app).post('/api/auth/register').send({
                first_name: 'Dup', last_name: 'User',
                email, password: 'Password123!',
            });
            expect(res.status).toBe(409);
            expect(res.body.success).toBe(false);
        });

        it('should reject missing fields', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send({ email: 'no@password.com' });
            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });
    });

    // ── Login ─────────────────────────────────
    describe('POST /api/auth/login', () => {
        it('should login a guest successfully', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email:    'james.kariuki@email.com',
                    password: 'Password123!',
                    userType: 'guest',
                });
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.accessToken).toBeDefined();
            expect(res.body.data.user.role).toBe('Guest');
        });

        it('should login an employee successfully', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email:    'alice.receptionist@grandhorizon.co.tz',
                    password: 'Password123!',
                    userType: 'employee',
                });
            expect(res.status).toBe(200);
            expect(res.body.data.user.role).toBe('Receptionist');
        });

        it('should reject wrong password', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email:    'james.kariuki@email.com',
                    password: 'WrongPassword!',
                    userType: 'guest',
                });
            expect([401, 429]).toContain(res.status);
            expect(res.body.success).toBe(false);
        });

        it('should reject missing userType', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: 'james.kariuki@email.com', password: 'Password123!' });
            expect(res.status).toBe(400);
        });
    });

    // ── Protected Route ───────────────────────
    describe('GET /api/auth/me', () => {
        it('should return user info with valid token', async () => {
            const login = await request(app)
                .post('/api/auth/login')
                .send({ email: 'james.kariuki@email.com', password: 'Password123!', userType: 'guest' });
            const token = login.body.data.accessToken;

            const res = await request(app)
                .get('/api/auth/me')
                .set('Authorization', `Bearer ${token}`);
            expect(res.status).toBe(200);
            expect(res.body.data.user.email).toBe('james.kariuki@email.com');
        });

        it('should reject request without token', async () => {
            const res = await request(app).get('/api/auth/me');
            expect([401, 429]).toContain(res.status);
        });

        it('should reject invalid token', async () => {
            const res = await request(app)
                .get('/api/auth/me')
                .set('Authorization', 'Bearer invalidtoken123');
            expect([401, 429]).toContain(res.status);
        });
    });
});
