// src/pages/accountant/AccountantDashboard.jsx
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { DollarSign, TrendingUp, CreditCard, FileText } from 'lucide-react';

export default function AccountantDashboard() {
    const location = useLocation();
    const [report,  setReport]  = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/reports/financial')
            .then(r => setReport(r.data.data))
            .catch(() => toast.error('Failed to load financial report.'))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <p style={{ color: 'var(--text-muted)' }}>Loading financial data…</p>
                </div>
            </main>
        </div>
    );

    return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <div className="page-header">
                        <h1>Financial <span>Dashboard</span></h1>
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            Report ID: {report?.report_id?.slice(0, 8)}…
                        </span>
                    </div>

                    {/* Summary Stats */}
                    <div className="stats-grid">
                        {[
                            { label: 'Total Revenue',    value: `$${parseFloat(report?.summary?.total_revenue || 0).toFixed(2)}`,  color: 'var(--gold)'    },
                            { label: 'Total Payments',   value: report?.summary?.total_payments || 0,                               color: 'var(--success)' },
                            { label: 'Average Payment',  value: `$${parseFloat(report?.summary?.avg_payment || 0).toFixed(2)}`,     color: 'var(--info)'    },
                            { label: 'Highest Payment',  value: `$${parseFloat(report?.summary?.highest_payment || 0).toFixed(2)}`, color: 'var(--warning)' },
                            { label: 'Outstanding Invoices', value: report?.outstanding?.count || 0,                                color: 'var(--danger)'  },
                            { label: 'Outstanding Amount',   value: `$${parseFloat(report?.outstanding?.total || 0).toFixed(2)}`,   color: 'var(--danger)'  },
                        ].map(s => (
                            <div className="stat-card" key={s.label}>
                                <div className="stat-label">{s.label}</div>
                                <div className="stat-value" style={{ color: s.color, fontSize: '1.6rem' }}>{s.value}</div>
                            </div>
                        ))}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                        {/* By Payment Method */}
                        <div className="card">
                            <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: '20px' }}>
                                Revenue by Payment Method
                            </h3>
                            {report?.by_method?.length === 0 ? (
                                <p style={{ color: 'var(--text-muted)' }}>No payment data yet.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {report?.by_method?.map(m => (
                                        <div key={m.method} style={{
                                            display: 'flex', justifyContent: 'space-between',
                                            alignItems: 'center', padding: '12px 16px',
                                            background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)',
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <CreditCard size={16} style={{ color: 'var(--gold)' }} />
                                                <span style={{ fontWeight: 500 }}>{m.method}</span>
                                                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                                    {m.count} payment{m.count > 1 ? 's' : ''}
                                                </span>
                                            </div>
                                            <span style={{ color: 'var(--gold)', fontWeight: 600 }}>
                                                ${parseFloat(m.total).toFixed(2)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* By Room Type */}
                        <div className="card">
                            <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: '20px' }}>
                                Revenue by Room Type
                            </h3>
                            {report?.by_room_type?.length === 0 ? (
                                <p style={{ color: 'var(--text-muted)' }}>No data yet.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {report?.by_room_type?.map(r => (
                                        <div key={r.style} style={{
                                            display: 'flex', justifyContent: 'space-between',
                                            alignItems: 'center', padding: '12px 16px',
                                            background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)',
                                        }}>
                                            <div>
                                                <span style={{ fontWeight: 500 }}>{r.style}</span>
                                                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: '8px' }}>
                                                    {r.payments} payment{r.payments > 1 ? 's' : ''}
                                                </span>
                                            </div>
                                            <span style={{ color: 'var(--gold)', fontWeight: 600 }}>
                                                ${parseFloat(r.revenue).toFixed(2)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
