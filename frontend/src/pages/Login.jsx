// src/pages/Login.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ROLE_REDIRECTS = {
    Guest:          '/guest',
    Receptionist:   '/receptionist',
    Manager:        '/manager',
    Housekeeper:    '/housekeeper',
    Administrator:  '/admin',
    Accountant:     '/accountant',
    Cashier:        '/accountant',
    Maintenance:    '/maintenance',
};

export default function Login() {
    const { login }    = useAuth();
    const navigate     = useNavigate();
    const [form, setForm] = useState({ email: '', password: '', userType: 'guest' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const user = await login(form.email, form.password, form.userType);
            toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
            navigate(ROLE_REDIRECTS[user.role] || '/guest');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Login failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.page}>
            {/* Left panel */}
            <div style={styles.left}>
                <div style={styles.leftInner}>
                    <div style={styles.brand}>
                        <div style={styles.brandIcon}>✦</div>
                        <h1 style={styles.brandName}>Grand Horizon</h1>
                        <p style={styles.brandTag}>Hotel Management System</p>
                    </div>
                    <div style={styles.features}>
                        {['Seamless bookings', 'Real-time room management', 'Secure payments', '24/7 operations'].map(f => (
                            <div key={f} style={styles.feature}>
                                <span style={styles.featureDot}>◆</span>
                                <span>{f}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right panel */}
            <div style={styles.right}>
                <div style={styles.formWrap}>
                    <h2 style={styles.title}>Sign In</h2>
                    <p style={styles.subtitle}>Access your dashboard</p>

                    {/* User type toggle */}
                    <div style={styles.toggle}>
                        {['guest', 'employee'].map(t => (
                            <button
                                key={t}
                                style={{
                                    ...styles.toggleBtn,
                                    ...(form.userType === t ? styles.toggleActive : {}),
                                }}
                                onClick={() => setForm({ ...form, userType: t })}
                                type="button"
                            >
                                {t === 'guest' ? '🛎 Guest' : '👔 Staff'}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Email Address</label>
                            <input
                                type="email" placeholder="you@example.com"
                                value={form.email}
                                onChange={e => setForm({ ...form, email: e.target.value })}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Password</label>
                            <input
                                type="password" placeholder="••••••••"
                                value={form.password}
                                onChange={e => setForm({ ...form, password: e.target.value })}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: '8px' }}
                            disabled={loading}
                        >
                            {loading ? 'Signing in…' : 'Sign In'}
                        </button>
                    </form>

                    <p style={styles.registerLink}>
                        New guest?{' '}
                        <a href="/register" style={{ color: 'var(--gold)' }}>Create account</a>
                    </p>

                    {/* Quick-login hints */}
                    <div style={styles.hints}>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '8px' }}>Quick access (demo):</p>
                        {[
                            { label: 'Guest',        email: 'james.kariuki@email.com',                  type: 'guest'    },
                            { label: 'Receptionist', email: 'alice.receptionist@grandhorizon.co.tz',    type: 'employee' },
                            { label: 'Admin',        email: 'david.admin@grandhorizon.co.tz',           type: 'employee' },
                            { label: 'Housekeeper',  email: 'clara.housekeeper@grandhorizon.co.tz',     type: 'employee' },
                        ].map(h => (
                            <button
                                key={h.label}
                                style={styles.hintBtn}
                                onClick={() => setForm({ email: h.email, password: 'Password123!', userType: h.type })}
                                type="button"
                            >
                                {h.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

const styles = {
    page: {
        display: 'flex', minHeight: '100vh',
    },
    left: {
        flex: 1, background: 'linear-gradient(135deg, #0d0d15 0%, #1a1208 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        borderRight: '1px solid var(--border)', padding: '48px',
        position: 'relative', overflow: 'hidden',
    },
    leftInner: {
        maxWidth: '400px', zIndex: 1,
    },
    brand: { marginBottom: '48px' },
    brandIcon: {
        fontSize: '2rem', color: 'var(--gold)', marginBottom: '12px', display: 'block',
    },
    brandName: {
        fontFamily: 'Playfair Display, serif',
        fontSize: '2.8rem', color: 'var(--text)', lineHeight: 1.1,
    },
    brandTag: {
        color: 'var(--text-muted)', marginTop: '8px', fontSize: '1rem',
    },
    features: { display: 'flex', flexDirection: 'column', gap: '16px' },
    feature: {
        display: 'flex', alignItems: 'center', gap: '12px',
        color: 'var(--text-muted)', fontSize: '0.95rem',
    },
    featureDot: { color: 'var(--gold)', fontSize: '0.6rem' },
    right: {
        width: '480px', display: 'flex', alignItems: 'center',
        justifyContent: 'center', padding: '48px',
        background: 'var(--bg)',
    },
    formWrap: { width: '100%', maxWidth: '380px' },
    title: {
        fontFamily: 'Playfair Display, serif',
        fontSize: '2rem', marginBottom: '6px',
    },
    subtitle: { color: 'var(--text-muted)', marginBottom: '32px' },
    toggle: {
        display: 'flex', gap: '8px', marginBottom: '28px',
        background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)',
        padding: '4px',
    },
    toggleBtn: {
        flex: 1, padding: '8px', border: 'none', borderRadius: '6px',
        cursor: 'pointer', background: 'transparent',
        color: 'var(--text-muted)', fontFamily: 'DM Sans, sans-serif',
        fontSize: '0.85rem', fontWeight: 500, transition: 'var(--transition)',
    },
    toggleActive: {
        background: 'var(--bg-hover)', color: 'var(--gold)',
    },
    registerLink: {
        marginTop: '20px', textAlign: 'center',
        fontSize: '0.85rem', color: 'var(--text-muted)',
    },
    hints: {
        marginTop: '28px', padding: '16px',
        background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border)',
    },
    hintBtn: {
        display: 'inline-block', margin: '4px',
        padding: '4px 10px', borderRadius: '4px',
        background: 'var(--bg-hover)', border: '1px solid var(--border)',
        color: 'var(--text-muted)', fontSize: '0.75rem',
        cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
    },
};
