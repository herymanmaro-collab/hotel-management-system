// src/pages/Unauthorized.jsx
export default function Unauthorized() {
    return (
        <div style={{
            minHeight: '100vh', display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            background: 'var(--bg)', textAlign: 'center', padding: '24px',
        }}>
            <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🚫</div>
            <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '2rem', marginBottom: '12px' }}>
                Access Denied
            </h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
                You don't have permission to view this page.
            </p>
            <a href="/login" className="btn btn-primary">Back to Login</a>
        </div>
    );
}
