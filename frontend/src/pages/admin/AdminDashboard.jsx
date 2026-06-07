// src/pages/admin/AdminDashboard.jsx
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Users, BedDouble, Bell, BarChart2 } from 'lucide-react';

export default function AdminDashboard() {
    const location = useLocation();
    const [stats, setStats] = useState({
        guests: 0, staff: 0, rooms: 0,
        available: 0, occupied: 0, notifications: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.get('/guests'),
            api.get('/staff'),
            api.get('/rooms'),
            api.get('/notifications'),
        ]).then(([g, s, r, n]) => {
            const rooms = r.data.data.rooms;
            setStats({
                guests:        g.data.data.guests.length,
                staff:         s.data.data.staff.length,
                rooms:         rooms.length,
                available:     rooms.filter(x => x.status === 'Available').length,
                occupied:      rooms.filter(x => x.status === 'Occupied').length,
                notifications: n.data.data.notifications.length,
            });
        }).catch(() => toast.error('Failed to load stats.'))
          .finally(() => setLoading(false));
    }, []);

    return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <div className="page-header">
                        <h1>Admin <span>Dashboard</span></h1>
                    </div>

                    <div className="stats-grid">
                        {[
                            { label: 'Total Guests',    value: stats.guests,        icon: Users,    color: 'var(--info)'    },
                            { label: 'Total Staff',     value: stats.staff,         icon: Users,    color: 'var(--gold)'    },
                            { label: 'Total Rooms',     value: stats.rooms,         icon: BedDouble,color: 'var(--text)'    },
                            { label: 'Available Rooms', value: stats.available,     icon: BedDouble,color: 'var(--success)' },
                            { label: 'Occupied Rooms',  value: stats.occupied,      icon: BedDouble,color: 'var(--warning)' },
                            { label: 'Notifications',   value: stats.notifications, icon: Bell,     color: 'var(--info)'    },
                        ].map(s => (
                            <div className="stat-card" key={s.label}>
                                <div className="stat-label">{s.label}</div>
                                <div className="stat-value" style={{ color: s.color }}>
                                    {loading ? '…' : s.value}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Quick Links */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                        {[
                            { label: 'Manage Users',    path: '/admin/users',   icon: Users,    desc: 'Add, edit, deactivate staff and guests' },
                            { label: 'Manage Rooms',    path: '/admin/rooms',   icon: BedDouble,desc: 'Update room status and details'          },
                            { label: 'View Reports',    path: '/admin/reports', icon: BarChart2,desc: 'Occupancy, financial, housekeeping'       },
                            { label: 'Notifications',   path: '/admin/users',   icon: Bell,     desc: 'Dispatch and manage alerts'              },
                        ].map(q => {
                            const Icon = q.icon;
                            return (
                                <a key={q.label} href={q.path} style={{ textDecoration: 'none' }}>
                                    <div className="card" style={{
                                        cursor: 'pointer', transition: 'var(--transition)',
                                        borderColor: 'transparent',
                                    }}
                                        onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--gold)'}
                                        onMouseLeave={e => e.currentTarget.style.borderColor = 'transparent'}
                                    >
                                        <Icon size={28} style={{ color: 'var(--gold)', marginBottom: '12px' }} />
                                        <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1rem', marginBottom: '6px' }}>
                                            {q.label}
                                        </h3>
                                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{q.desc}</p>
                                    </div>
                                </a>
                            );
                        })}
                    </div>
                </div>
            </main>
        </div>
    );
}
