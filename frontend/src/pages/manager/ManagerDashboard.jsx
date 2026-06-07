// src/pages/manager/ManagerDashboard.jsx
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Users, ClipboardList, Wrench, BarChart2 } from 'lucide-react';

export default function ManagerDashboard() {
    const location = useLocation();
    const [stats, setStats] = useState({
        staff: 0, hkPending: 0, maintOpen: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.get('/staff'),
            api.get('/housekeeping'),
            api.get('/maintenance'),
        ]).then(([s, hk, m]) => {
            setStats({
                staff:     s.data.data.staff.length,
                hkPending: hk.data.data.tasks.filter(t => t.status === 'Pending').length,
                maintOpen: m.data.data.requests.filter(r => !['Repaired','Closed'].includes(r.status)).length,
            });
        }).catch(() => toast.error('Failed to load data.'))
          .finally(() => setLoading(false));
    }, []);

    const quickLinks = [
        { label: 'Staff Management',  path: '/manager/staff',        icon: Users,         desc: 'Manage employees and roles'          },
        { label: 'Reports',           path: '/manager/reports',      icon: BarChart2,     desc: 'Occupancy, financial summaries'      },
        { label: 'Housekeeping',      path: '/manager/housekeeping', icon: ClipboardList, desc: `${stats.hkPending} pending tasks`    },
        { label: 'Maintenance',       path: '/manager/maintenance',  icon: Wrench,        desc: `${stats.maintOpen} open requests`    },
    ];

    return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <div className="page-header">
                        <h1>Manager <span>Dashboard</span></h1>
                    </div>

                    <div className="stats-grid">
                        {[
                            { label: 'Total Staff',         value: stats.staff,     color: 'var(--gold)'    },
                            { label: 'Pending HK Tasks',    value: stats.hkPending, color: 'var(--warning)' },
                            { label: 'Open Maintenance',    value: stats.maintOpen, color: 'var(--danger)'  },
                        ].map(s => (
                            <div className="stat-card" key={s.label}>
                                <div className="stat-label">{s.label}</div>
                                <div className="stat-value" style={{ color: s.color }}>
                                    {loading ? '…' : s.value}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                        {quickLinks.map(q => {
                            const Icon = q.icon;
                            return (
                                <a key={q.label} href={q.path} style={{ textDecoration: 'none' }}>
                                    <div className="card" style={{ cursor: 'pointer', transition: 'var(--transition)', borderColor: 'transparent' }}
                                        onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--gold)'}
                                        onMouseLeave={e => e.currentTarget.style.borderColor = 'transparent'}
                                    >
                                        <Icon size={28} style={{ color: 'var(--gold)', marginBottom: '12px' }} />
                                        <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1rem', marginBottom: '6px' }}>{q.label}</h3>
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
