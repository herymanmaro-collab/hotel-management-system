// src/pages/Register.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import toast from 'react-hot-toast';

export default function Register() {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        first_name: '', last_name: '', email: '',
        phone: '', password: '', confirm_password: '',
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.password !== form.confirm_password) {
            toast.error('Passwords do not match.');
            return;
        }
        setLoading(true);
        try {
            const res = await api.post('/auth/register', {
                first_name: form.first_name,
                last_name:  form.last_name,
                email:      form.email,
                phone:      form.phone,
                password:   form.password,
            });
            const { accessToken, refreshToken, user } = res.data.data;
            localStorage.setItem('accessToken',  accessToken);
            localStorage.setItem('refreshToken', refreshToken);
            localStorage.setItem('user',         JSON.stringify(user));
            toast.success('Account created! Welcome.');
            navigate('/guest');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Registration failed.');
        } finally {
            setLoading(false);
        }
    };

    const f = (field) => ({
        value: form[field],
        onChange: e => setForm({ ...form, [field]: e.target.value }),
    });

    return (
        <div style={styles.page}>
            <div style={styles.card}>
                <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                    <div style={{ color: 'var(--gold)', fontSize: '1.5rem' }}>✦</div>
                    <h1 style={styles.title}>Create Account</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Join Grand Horizon Hotel</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div className="form-group">
                            <label>First Name</label>
                            <input type="text" placeholder="James" required {...f('first_name')} />
                        </div>
                        <div className="form-group">
                            <label>Last Name</label>
                            <input type="text" placeholder="Kariuki" required {...f('last_name')} />
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Email Address</label>
                        <input type="email" placeholder="you@example.com" required {...f('email')} />
                    </div>
                    <div className="form-group">
                        <label>Phone Number</label>
                        <input type="tel" placeholder="+255700000000" {...f('phone')} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div className="form-group">
                            <label>Password</label>
                            <input type="password" placeholder="Min. 8 chars" required {...f('password')} />
                        </div>
                        <div className="form-group">
                            <label>Confirm Password</label>
                            <input type="password" placeholder="••••••••" required {...f('confirm_password')} />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: '8px' }}
                        disabled={loading}
                    >
                        {loading ? 'Creating account…' : 'Create Account'}
                    </button>
                </form>

                <p style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Already have an account?{' '}
                    <a href="/login" style={{ color: 'var(--gold)' }}>Sign in</a>
                </p>
            </div>
        </div>
    );
}

const styles = {
    page: {
        minHeight: '100vh', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg)', padding: '24px',
    },
    card: {
        width: '100%', maxWidth: '520px',
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', padding: '40px',
    },
    title: {
        fontFamily: 'Playfair Display, serif',
        fontSize: '1.8rem', marginTop: '8px',
    },
};
