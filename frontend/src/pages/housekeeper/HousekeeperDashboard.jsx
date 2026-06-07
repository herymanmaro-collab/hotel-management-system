// src/pages/housekeeper/HousekeeperDashboard.jsx
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { ClipboardList, CheckCircle, AlertTriangle, Clock } from 'lucide-react';

const statusColor = (s) => {
    const map = {
        'Pending':              'badge-warning',
        'In Progress':          'badge-info',
        'Cleaned':              'badge-success',
        'Inspected':            'badge-gold',
        'Maintenance Required': 'badge-danger',
    };
    return map[s] || 'badge-muted';
};

const NEXT_STATUS = {
    'Pending':     'In Progress',
    'In Progress': 'Cleaned',
    'Cleaned':     'Inspected',
};

export default function HousekeeperDashboard() {
    const location = useLocation();
    const [tasks,   setTasks]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);

    useEffect(() => {
        api.get('/housekeeping/my')
            .then(r => setTasks(r.data.data.tasks))
            .catch(() => toast.error('Failed to load tasks.'))
            .finally(() => setLoading(false));
    }, []);

    const updateStatus = async (taskId, status, notes) => {
        setUpdating(taskId);
        try {
            await api.patch(`/housekeeping/${taskId}/status`, { status, notes });
            toast.success(`Task updated to "${status}".`);
            setTasks(prev => prev.map(t =>
                t.hk_id === taskId ? { ...t, status } : t
            ));
        } catch (err) {
            toast.error(err.response?.data?.message || 'Update failed.');
        } finally {
            setUpdating(null);
        }
    };

    const flagMaintenance = async (taskId) => {
        const notes = prompt('Describe the maintenance issue:');
        if (!notes) return;
        await updateStatus(taskId, 'Maintenance Required', notes);
    };

    const pending    = tasks.filter(t => t.status === 'Pending').length;
    const inProgress = tasks.filter(t => t.status === 'In Progress').length;
    const cleaned    = tasks.filter(t => t.status === 'Cleaned').length;
    const maint      = tasks.filter(t => t.status === 'Maintenance Required').length;

    return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <div className="page-header">
                        <h1>My <span>Tasks</span></h1>
                    </div>

                    <div className="stats-grid">
                        {[
                            { label: 'Pending',              value: pending,    color: 'var(--warning)' },
                            { label: 'In Progress',          value: inProgress, color: 'var(--info)'    },
                            { label: 'Cleaned',              value: cleaned,    color: 'var(--success)' },
                            { label: 'Maintenance Required', value: maint,      color: 'var(--danger)'  },
                        ].map(s => (
                            <div className="stat-card" key={s.label}>
                                <div className="stat-label">{s.label}</div>
                                <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                            </div>
                        ))}
                    </div>

                    <div className="card">
                        <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: '20px' }}>
                            Housekeeping Tasks
                        </h3>

                        {loading ? (
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>Loading…</p>
                        ) : tasks.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '60px' }}>
                                <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '12px' }} />
                                <p style={{ color: 'var(--text-muted)' }}>All tasks complete!</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {tasks.map(task => (
                                    <div key={task.hk_id} style={{
                                        background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)',
                                        border: '1px solid var(--border)', padding: '16px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                        gap: '16px', flexWrap: 'wrap',
                                    }}>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                                                <span style={{ fontWeight: 600 }}>Room {task.room_number}</span>
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{task.style}</span>
                                                <span className={`badge ${statusColor(task.status)}`}>{task.status}</span>
                                            </div>
                                            {task.notes && (
                                                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{task.notes}</p>
                                            )}
                                            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                                Scheduled: {new Date(task.scheduled_date).toLocaleDateString()}
                                                {task.floor && ` · Floor ${task.floor}`}
                                            </p>
                                        </div>

                                        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                                            {NEXT_STATUS[task.status] && (
                                                <button
                                                    className="btn btn-primary btn-sm"
                                                    onClick={() => updateStatus(task.hk_id, NEXT_STATUS[task.status])}
                                                    disabled={updating === task.hk_id}
                                                >
                                                    {updating === task.hk_id ? '…' : `Mark ${NEXT_STATUS[task.status]}`}
                                                </button>
                                            )}
                                            {!['Maintenance Required', 'Inspected', 'Cleaned'].includes(task.status) && (
                                                <button
                                                    className="btn btn-danger btn-sm"
                                                    onClick={() => flagMaintenance(task.hk_id)}
                                                    disabled={updating === task.hk_id}
                                                >
                                                    <AlertTriangle size={13} /> Flag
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
