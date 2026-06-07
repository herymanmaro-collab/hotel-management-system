// src/pages/maintenance/MaintenanceDashboard.jsx
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Wrench, CheckCircle, Clock, AlertTriangle } from 'lucide-react';

const priorityColor = (p) => {
    const map = { Critical:'badge-danger', High:'badge-warning', Medium:'badge-info', Low:'badge-muted' };
    return map[p] || 'badge-muted';
};

const statusColor = (s) => {
    const map = {
        'Requested':   'badge-warning',
        'Assigned':    'badge-info',
        'In Progress': 'badge-info',
        'Tested':      'badge-gold',
        'Repaired':    'badge-success',
        'Closed':      'badge-muted',
    };
    return map[s] || 'badge-muted';
};

const NEXT_STATUS = {
    'Assigned':    'In Progress',
    'In Progress': 'Tested',
    'Tested':      'Repaired',
    'Repaired':    'Closed',
};

export default function MaintenanceDashboard() {
    const location = useLocation();
    const [requests, setRequests] = useState([]);
    const [loading,  setLoading]  = useState(true);
    const [updating, setUpdating] = useState(null);

    useEffect(() => {
        api.get('/maintenance/my')
            .then(r => setRequests(r.data.data.requests))
            .catch(() => toast.error('Failed to load requests.'))
            .finally(() => setLoading(false));
    }, []);

    const updateStatus = async (id, status) => {
        const notes = ['Repaired', 'Closed'].includes(status)
            ? prompt('Add resolution notes:') : null;
        setUpdating(id);
        try {
            await api.patch(`/maintenance/${id}/status`, {
                status,
                ...(notes && { resolution_notes: notes }),
            });
            toast.success(`Updated to "${status}".`);
            setRequests(prev => prev.map(r =>
                r.request_id === id ? { ...r, status } : r
            ));
        } catch (err) {
            toast.error(err.response?.data?.message || 'Update failed.');
        } finally {
            setUpdating(null);
        }
    };

    const open     = requests.filter(r => !['Repaired','Closed'].includes(r.status)).length;
    const repaired = requests.filter(r => r.status === 'Repaired').length;
    const critical = requests.filter(r => r.priority === 'Critical').length;

    return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <div className="page-header">
                        <h1>Maintenance <span>Requests</span></h1>
                    </div>

                    <div className="stats-grid">
                        {[
                            { label: 'Open Requests', value: open,     color: 'var(--warning)' },
                            { label: 'Repaired',      value: repaired, color: 'var(--success)' },
                            { label: 'Critical',      value: critical, color: 'var(--danger)'  },
                            { label: 'Total',         value: requests.length, color: 'var(--gold)' },
                        ].map(s => (
                            <div className="stat-card" key={s.label}>
                                <div className="stat-label">{s.label}</div>
                                <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                            </div>
                        ))}
                    </div>

                    <div className="card">
                        <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: '20px' }}>My Assigned Requests</h3>

                        {loading ? (
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>Loading…</p>
                        ) : requests.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '60px' }}>
                                <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '12px' }} />
                                <p style={{ color: 'var(--text-muted)' }}>No requests assigned to you.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {requests.map(req => (
                                    <div key={req.request_id} style={{
                                        background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)',
                                        border: '1px solid var(--border)', padding: '16px',
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                                                    <span style={{ fontWeight: 600 }}>Room {req.room_number}</span>
                                                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{req.style}</span>
                                                    <span className={`badge ${priorityColor(req.priority)}`}>{req.priority}</span>
                                                    <span className={`badge ${statusColor(req.status)}`}>{req.status}</span>
                                                </div>
                                                <p style={{ fontSize: '0.88rem', color: 'var(--text)', marginBottom: '4px' }}>
                                                    {req.description}
                                                </p>
                                                {req.resolution_notes && (
                                                    <p style={{ fontSize: '0.8rem', color: 'var(--success)', marginTop: '4px' }}>
                                                        ✓ {req.resolution_notes}
                                                    </p>
                                                )}
                                                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                                                    Reported: {new Date(req.requested_at).toLocaleDateString()}
                                                </p>
                                            </div>

                                            {NEXT_STATUS[req.status] && (
                                                <button
                                                    className="btn btn-primary btn-sm"
                                                    onClick={() => updateStatus(req.request_id, NEXT_STATUS[req.status])}
                                                    disabled={updating === req.request_id}
                                                    style={{ flexShrink: 0 }}
                                                >
                                                    <Wrench size={13} />
                                                    {updating === req.request_id ? '…' : `Mark ${NEXT_STATUS[req.status]}`}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
