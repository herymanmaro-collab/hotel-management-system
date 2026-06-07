// src/pages/admin/AdminUsers.jsx
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Plus, UserX, UserCheck } from 'lucide-react';

const POSITIONS = [
    'Receptionist','Manager','Housekeeper',
    'Administrator','Accountant','Maintenance','Cashier',
];

export default function AdminUsers() {
    const location = useLocation();
    const [staff,   setStaff]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({
        first_name:'', last_name:'', email:'',
        phone:'', position:'Receptionist', password:'',
    });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get('/staff')
            .then(r => setStaff(r.data.data.staff))
            .catch(() => toast.error('Failed to load staff.'))
            .finally(() => setLoading(false));
    }, []);

    const addStaff = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await api.post('/staff', form);
            setStaff(prev => [res.data.data.staff, ...prev]);
            toast.success('Staff member added!');
            setShowForm(false);
            setForm({ first_name:'', last_name:'', email:'', phone:'', position:'Receptionist', password:'' });
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to add staff.');
        } finally {
            setSaving(false);
        }
    };

    const toggleStatus = async (id, current) => {
        try {
            await api.patch(`/staff/${id}/status`, { is_active: !current });
            setStaff(prev => prev.map(s => s.employee_id === id ? { ...s, is_active: !current } : s));
            toast.success(`Account ${!current ? 'activated' : 'deactivated'}.`);
        } catch (err) {
            toast.error('Failed to update status.');
        }
    };

    const f = (field) => ({
        value: form[field],
        onChange: e => setForm({ ...form, [field]: e.target.value }),
    });

    return (
        <div className="layout">
            <Sidebar activePath={location.pathname} />
            <main className="main-content">
                <div className="page">
                    <div className="page-header">
                        <h1>User <span>Management</span></h1>
                        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                            <Plus size={16} /> Add Staff
                        </button>
                    </div>

                    {/* Add Staff Form */}
                    {showForm && (
                        <div className="card" style={{ marginBottom: '24px' }}>
                            <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: '20px' }}>New Staff Member</h3>
                            <form onSubmit={addStaff}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label>First Name</label>
                                        <input type="text" required {...f('first_name')} />
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label>Last Name</label>
                                        <input type="text" required {...f('last_name')} />
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label>Email</label>
                                        <input type="email" required {...f('email')} />
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label>Phone</label>
                                        <input type="tel" {...f('phone')} />
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label>Position</label>
                                        <select {...f('position')}>
                                            {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label>Password</label>
                                        <input type="password" required minLength={8} {...f('password')} />
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                                    <button type="submit" className="btn btn-primary" disabled={saving}>
                                        {saving ? 'Saving…' : 'Add Staff'}
                                    </button>
                                    <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Staff Table */}
                    <div className="card">
                        <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: '20px' }}>
                            All Staff ({staff.length})
                        </h3>
                        {loading ? (
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>Loading…</p>
                        ) : (
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Email</th>
                                            <th>Position</th>
                                            <th>Phone</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {staff.map(s => (
                                            <tr key={s.employee_id}>
                                                <td style={{ fontWeight: 600 }}>{s.first_name} {s.last_name}</td>
                                                <td style={{ color: 'var(--text-muted)' }}>{s.email}</td>
                                                <td><span className="badge badge-gold">{s.position}</span></td>
                                                <td style={{ color: 'var(--text-muted)' }}>{s.phone || '—'}</td>
                                                <td>
                                                    <span className={`badge ${s.is_active ? 'badge-success' : 'badge-danger'}`}>
                                                        {s.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button
                                                        className={`btn btn-sm ${s.is_active ? 'btn-danger' : 'btn-success'}`}
                                                        onClick={() => toggleStatus(s.employee_id, s.is_active)}
                                                    >
                                                        {s.is_active
                                                            ? <><UserX size={13} /> Deactivate</>
                                                            : <><UserCheck size={13} /> Activate</>
                                                        }
                                                    </button>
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
