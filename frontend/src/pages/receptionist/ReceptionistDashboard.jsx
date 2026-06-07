// src/pages/receptionist/ReceptionistDashboard.jsx
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Calendar, BedDouble, UserCheck, Clock } from 'lucide-react';

const statusColor = (s) => {
    const map = {
        'Confirmed':   'badge-info',
        'Checked-In':  'badge-success',
        'Checked-Out': 'badge-muted',
        'Cancelled':   'badge-danger',
        'Pending':     'badge-warning',
    };
    return map[s] || 'badge-muted';
};

export default function ReceptionistDashboard() {
    const location = useLocation();
    const [bookings, setBookings] = useState([]);
    const [rooms,    setRooms]    = useState([]);
    const [loading,  setLoading]  = useState(true);
    const [checkingIn, setCheckingIn] = useState(null);

    useEffect(() => {
        Promise.all([
            api.get('/bookings'),
            api.get('/rooms'),
        ]).then(([b, r]) => {
            setBookings(b.data.data.bookings);
            setRooms(r.data.data.rooms);
        }).catch(() => toast.error('Failed to load data.'))
          .finally(() => setLoading(false));
    }, []);

    const handleCheckIn = async (bookingId) => {
        setCheckingIn(bookingId);
        try {
            await api.post(`/checkin/${bookingId}`);
            toast.success('Guest checked in successfully!');
            setBookings(prev => prev.map(b =>
                b.booking_id === bookingId ? { ...b, status: 'Checked-In' } : b
            ));
        } catch (err) {
            toast.error(err.response?.data?.message || 'Check-in failed.');
        } finally {
            setCheckingIn(null);
        }
    };

    const available    = rooms.filter(r => r.status === 'Available').length;
    const occupied     = rooms.filter(r => r.status === 'Occupied').length;
    const dirty        = rooms.filter(r => r.status === 'Dirty').length;
    const maintenance  = rooms.filter(r => r.status === 'Under Maintenance').length;
    const todayCheckins = bookings.filter(b =>
        b.status === 'Confirmed' &&
        new Date(b.check_in_date).toDateString() === new Date().toDateString()
    ).length;

    return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <div className="page-header">
                        <h1>Receptionist <span>Dashboard</span></h1>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <a href="/receptionist/bookings" className="btn btn-outline">
                                <Calendar size={16} /> All Bookings
                            </a>
                        </div>
                    </div>

                    {/* Room Stats */}
                    <div className="stats-grid">
                        {[
                            { label: 'Available',        value: available,     color: 'var(--success)' },
                            { label: 'Occupied',         value: occupied,      color: 'var(--info)'    },
                            { label: 'Dirty',            value: dirty,         color: 'var(--warning)' },
                            { label: 'Under Maintenance',value: maintenance,   color: 'var(--danger)'  },
                            { label: "Today's Check-Ins",value: todayCheckins, color: 'var(--gold)'    },
                        ].map(s => (
                            <div className="stat-card" key={s.label}>
                                <div className="stat-label">{s.label}</div>
                                <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                            </div>
                        ))}
                    </div>

                    {/* Today's Check-Ins */}
                    <div className="card" style={{ marginBottom: '24px' }}>
                        <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: '20px' }}>
                            Pending Check-Ins
                        </h3>
                        {loading ? (
                            <p style={{ color: 'var(--text-muted)' }}>Loading…</p>
                        ) : (
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Guest</th>
                                            <th>Room</th>
                                            <th>Check-In</th>
                                            <th>Check-Out</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {bookings
                                            .filter(b => b.status === 'Confirmed')
                                            .slice(0, 10)
                                            .map(b => (
                                                <tr key={b.booking_id}>
                                                    <td>
                                                        <div style={{ fontWeight: 600 }}>{b.guest_name}</div>
                                                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.guest_email}</div>
                                                    </td>
                                                    <td>Room {b.room_number} — {b.style}</td>
                                                    <td>{new Date(b.check_in_date).toLocaleDateString()}</td>
                                                    <td>{new Date(b.check_out_date).toLocaleDateString()}</td>
                                                    <td><span className={`badge ${statusColor(b.status)}`}>{b.status}</span></td>
                                                    <td>
                                                        <button
                                                            className="btn btn-success btn-sm"
                                                            onClick={() => handleCheckIn(b.booking_id)}
                                                            disabled={checkingIn === b.booking_id}
                                                        >
                                                            <UserCheck size={14} />
                                                            {checkingIn === b.booking_id ? '…' : 'Check In'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        {bookings.filter(b => b.status === 'Confirmed').length === 0 && (
                                            <tr>
                                                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px' }}>
                                                    No pending check-ins.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Active Stays */}
                    <div className="card">
                        <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: '20px' }}>
                            Active Stays
                        </h3>
                        <div className="table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Guest</th>
                                        <th>Room</th>
                                        <th>Check-Out</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {bookings
                                        .filter(b => b.status === 'Checked-In')
                                        .map(b => (
                                            <tr key={b.booking_id}>
                                                <td>
                                                    <div style={{ fontWeight: 600 }}>{b.guest_name}</div>
                                                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.guest_phone}</div>
                                                </td>
                                                <td>Room {b.room_number} — {b.style}</td>
                                                <td>{new Date(b.check_out_date).toLocaleDateString()}</td>
                                                <td><span className="badge badge-success">Checked-In</span></td>
                                            </tr>
                                        ))}
                                    {bookings.filter(b => b.status === 'Checked-In').length === 0 && (
                                        <tr>
                                            <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px' }}>
                                                No active stays.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
