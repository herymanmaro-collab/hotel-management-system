// src/pages/guest/SearchRooms.jsx
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Search, BedDouble, Users, DollarSign } from 'lucide-react';

const STYLES = ['Standard', 'Deluxe', 'Family', 'Business Suite'];

export default function SearchRooms() {
    const location = useLocation();
    const [form, setForm] = useState({
        check_in_date: '', check_out_date: '',
        style: '', capacity: '',
    });
    const [rooms,   setRooms]   = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [booking, setBooking]   = useState({ roomId: null, loading: false });

    const search = async (e) => {
        e.preventDefault();
        if (!form.check_in_date || !form.check_out_date) {
            toast.error('Please select check-in and check-out dates.');
            return;
        }
        setLoading(true);
        try {
            const params = new URLSearchParams({
                check_in_date:  form.check_in_date,
                check_out_date: form.check_out_date,
                ...(form.style    && { style:    form.style    }),
                ...(form.capacity && { capacity: form.capacity }),
            });
            const res = await api.get(`/rooms/search?${params}`);
            setRooms(res.data.data.rooms);
            setSearched(true);
        } catch (err) {
            toast.error('Search failed.');
        } finally {
            setLoading(false);
        }
    };

    const book = async (roomId) => {
        setBooking({ roomId, loading: true });
        try {
            await api.post('/bookings', {
                room_id:        roomId,
                check_in_date:  form.check_in_date,
                check_out_date: form.check_out_date,
                adults: parseInt(form.capacity) || 1,
            });
            toast.success('Booking confirmed! Check your dashboard.');
            setRooms(prev => prev.filter(r => r.room_id !== roomId));
        } catch (err) {
            toast.error(err.response?.data?.message || 'Booking failed.');
        } finally {
            setBooking({ roomId: null, loading: false });
        }
    };

    return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <div className="page-header">
                        <h1>Search <span>Rooms</span></h1>
                    </div>

                    {/* Search Form */}
                    <div className="card" style={{ marginBottom: '24px' }}>
                        <form onSubmit={search}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', alignItems: 'end' }}>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Check-In Date</label>
                                    <input type="date" value={form.check_in_date}
                                        min={new Date().toISOString().split('T')[0]}
                                        onChange={e => setForm({ ...form, check_in_date: e.target.value })} />
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Check-Out Date</label>
                                    <input type="date" value={form.check_out_date}
                                        min={form.check_in_date || new Date().toISOString().split('T')[0]}
                                        onChange={e => setForm({ ...form, check_out_date: e.target.value })} />
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Room Type</label>
                                    <select value={form.style} onChange={e => setForm({ ...form, style: e.target.value })}>
                                        <option value="">All Types</option>
                                        {STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Guests</label>
                                    <select value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })}>
                                        <option value="">Any</option>
                                        {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} Guest{n > 1 ? 's' : ''}</option>)}
                                    </select>
                                </div>
                                <button type="submit" className="btn btn-primary" disabled={loading}>
                                    <Search size={16} />
                                    {loading ? 'Searching…' : 'Search'}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Results */}
                    {searched && (
                        <>
                            <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
                                {rooms.length} room{rooms.length !== 1 ? 's' : ''} available
                            </p>
                            {rooms.length === 0 ? (
                                <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
                                    <BedDouble size={48} style={{ color: 'var(--border)', marginBottom: '12px' }} />
                                    <p style={{ color: 'var(--text-muted)' }}>No rooms available for selected dates.</p>
                                </div>
                            ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                                    {rooms.map(room => (
                                        <div key={room.room_id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            {/* Room type color bar */}
                                            <div style={{
                                                height: '4px', borderRadius: '2px',
                                                background: {
                                                    Standard: '#3498db',
                                                    Deluxe: '#9b59b6',
                                                    Family: '#2ecc71',
                                                    'Business Suite': '#c9a84c',
                                                }[room.style] || 'var(--gold)',
                                            }} />

                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                <div>
                                                    <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.2rem' }}>
                                                        Room {room.room_number}
                                                    </h3>
                                                    <span className="badge badge-gold" style={{ marginTop: '4px' }}>{room.style}</span>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <div style={{ color: 'var(--gold)', fontFamily: 'Playfair Display, serif', fontSize: '1.4rem' }}>
                                                        ${parseFloat(room.price_per_night).toFixed(0)}
                                                    </div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>/night</div>
                                                </div>
                                            </div>

                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                                {room.description}
                                            </p>

                                            <div style={{ display: 'flex', gap: '16px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                                <span><Users size={12} style={{ marginRight: 4 }} />Up to {room.capacity} guests</span>
                                                <span>Floor {room.floor}</span>
                                            </div>

                                            {form.check_in_date && form.check_out_date && (
                                                <div style={{
                                                    padding: '10px 12px', borderRadius: '8px',
                                                    background: 'rgba(201,168,76,0.08)',
                                                    border: '1px solid rgba(201,168,76,0.2)',
                                                    display: 'flex', justifyContent: 'space-between',
                                                    fontSize: '0.85rem',
                                                }}>
                                                    <span style={{ color: 'var(--text-muted)' }}>{room.nights} night{room.nights > 1 ? 's' : ''}</span>
                                                    <span style={{ color: 'var(--gold)', fontWeight: 600 }}>
                                                        Total: ${parseFloat(room.total_price).toFixed(2)}
                                                    </span>
                                                </div>
                                            )}

                                            <button
                                                className="btn btn-primary"
                                                style={{ width: '100%', justifyContent: 'center' }}
                                                onClick={() => book(room.room_id)}
                                                disabled={booking.loading && booking.roomId === room.room_id}
                                            >
                                                {booking.loading && booking.roomId === room.room_id ? 'Booking…' : 'Book Now'}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}
