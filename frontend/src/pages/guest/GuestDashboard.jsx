// src/pages/guest/GuestDashboard.jsx
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Calendar, BedDouble, Star, Clock } from 'lucide-react';

const statusColor = (s) => {
    const map = {
        'Confirmed': 'badge-info',
        'Checked-In': 'badge-success',
        'Checked-Out': 'badge-muted',
        'Cancelled': 'badge-danger',
        'Pending': 'badge-warning',
    };
    return map[s] || 'badge-muted';
};

export default function GuestDashboard() {
    const { user }      = useAuth();
    const location      = useLocation();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading]   = useState(true);

    useEffect(() => {
        api.get('/bookings/my')
            .then(r => setBookings(r.data.data.bookings))
            .catch(() => toast.error('Failed to load bookings.'))
            .finally(() => setLoading(false));
    }, []);

    const active    = bookings.filter(b => b.status === 'Checked-In').length;
    const upcoming  = bookings.filter(b => b.status === 'Confirmed').length;
    const completed = bookings.filter(b => b.status === 'Checked-Out').length;

    return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <div className="page-header">
                        <div>
                            <h1>Welcome, <span>{user?.name?.split(' ')[0]}</span></h1>
                            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
                                Here's your stay overview
                            </p>
                        </div>
                        <a href="/guest/search" className="btn btn-primary">
                            <BedDouble size={16} /> Book a Room
                        </a>
                    </div>

                    {/* Stats */}
                    <div className="stats-grid">
                        {[
                            { label: 'Active Stay',   value: active,    icon: BedDouble, sub: 'Currently checked in'  },
                            { label: 'Upcoming',      value: upcoming,  icon: Calendar,  sub: 'Confirmed bookings'     },
                            { label: 'Completed',     value: completed, icon: Star,      sub: 'Past stays'             },
                            { label: 'Total Bookings',value: bookings.length, icon: Clock, sub: 'All time'            },
                        ].map(s => (
                            <div className="stat-card" key={s.label}>
                                <div className="stat-label">{s.label}</div>
                                <div className="stat-value">{s.value}</div>
                                <div className="stat-sub">{s.sub}</div>
                            </div>
                        ))}
                    </div>

                    {/* Bookings Table */}
                    <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ fontFamily: 'Playfair Display, serif' }}>My Bookings</h3>
                        </div>

                        {loading ? (
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>Loading…</p>
                        ) : bookings.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                                <BedDouble size={48} style={{ color: 'var(--border)', marginBottom: '12px' }} />
                                <p style={{ color: 'var(--text-muted)' }}>No bookings yet.</p>
                                <a href="/guest/search" className="btn btn-primary" style={{ marginTop: '16px' }}>Search Rooms</a>
                            </div>
                        ) : (
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Room</th>
                                            <th>Check-In</th>
                                            <th>Check-Out</th>
                                            <th>Status</th>
                                            <th>Total</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {bookings.map(b => (
                                            <tr key={b.booking_id}>
                                                <td>
                                                    <div style={{ fontWeight: 600 }}>Room {b.room_number}</div>
                                                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.style}</div>
                                                </td>
                                                <td>{new Date(b.check_in_date).toLocaleDateString()}</td>
                                                <td>{new Date(b.check_out_date).toLocaleDateString()}</td>
                                                <td><span className={`badge ${statusColor(b.status)}`}>{b.status}</span></td>
                                                <td style={{ color: 'var(--gold)' }}>
                                                    {b.total_amount ? `$${parseFloat(b.total_amount).toFixed(2)}` : '—'}
                                                </td>
                                                <td>
                                                    {['Confirmed', 'Pending'].includes(b.status) && (
                                                        <CancelButton bookingId={b.booking_id} onCancel={() =>
                                                            setBookings(prev => prev.map(x =>
                                                                x.booking_id === b.booking_id
                                                                    ? { ...x, status: 'Cancelled' } : x
                                                            ))
                                                        } />
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}

function CancelButton({ bookingId, onCancel }) {
    const [loading, setLoading] = useState(false);

    const cancel = async () => {
        if (!confirm('Cancel this booking?')) return;
        setLoading(true);
        try {
            await api.patch(`/bookings/${bookingId}/cancel`);
            toast.success('Booking cancelled.');
            onCancel();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to cancel.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <button className="btn btn-danger btn-sm" onClick={cancel} disabled={loading}>
            {loading ? '…' : 'Cancel'}
        </button>
    );
}
