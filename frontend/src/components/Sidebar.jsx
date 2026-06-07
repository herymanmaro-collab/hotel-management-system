// src/components/Sidebar.jsx
import { useAuth } from '../context/AuthContext';
import {
    Home, Calendar, BedDouble, ClipboardList,
    Wrench, Bell, BarChart2, Users, Settings,
    LogOut, UserCheck,
} from 'lucide-react';

const NAV_ITEMS = {
    Guest: [
        { icon: Home,          label: 'Dashboard',   path: '/guest'            },
        { icon: BedDouble,     label: 'Search Rooms', path: '/guest/search'    },
        { icon: Calendar,      label: 'My Bookings',  path: '/guest/bookings'  },
        { icon: Bell,          label: 'Notifications',path: '/guest/notifications'},
    ],
    Receptionist: [
        { icon: Home,          label: 'Dashboard',   path: '/receptionist'           },
        { icon: Calendar,      label: 'Bookings',    path: '/receptionist/bookings'  },
        { icon: UserCheck,     label: 'Check-In',    path: '/receptionist/checkin'   },
        { icon: BedDouble,     label: 'Rooms',       path: '/receptionist/rooms'     },
    ],
    Housekeeper: [
        { icon: Home,          label: 'Dashboard',   path: '/housekeeper'            },
        { icon: ClipboardList, label: 'My Tasks',    path: '/housekeeper/tasks'      },
    ],
    Manager: [
        { icon: Home,          label: 'Dashboard',   path: '/manager'                },
        { icon: Users,         label: 'Staff',       path: '/manager/staff'          },
        { icon: BarChart2,     label: 'Reports',     path: '/manager/reports'        },
        { icon: ClipboardList, label: 'Housekeeping',path: '/manager/housekeeping'   },
        { icon: Wrench,        label: 'Maintenance', path: '/manager/maintenance'    },
    ],
    Administrator: [
        { icon: Home,          label: 'Dashboard',   path: '/admin'                  },
        { icon: Users,         label: 'Users',       path: '/admin/users'            },
        { icon: BedDouble,     label: 'Rooms',       path: '/admin/rooms'            },
        { icon: BarChart2,     label: 'Reports',     path: '/admin/reports'          },
        { icon: Settings,      label: 'Settings',    path: '/admin/settings'         },
    ],
    Accountant: [
        { icon: Home,          label: 'Dashboard',   path: '/accountant'             },
        { icon: BarChart2,     label: 'Reports',     path: '/accountant/reports'     },
    ],
    Cashier: [
        { icon: Home,          label: 'Dashboard',   path: '/accountant'             },
        { icon: BarChart2,     label: 'Reports',     path: '/accountant/reports'     },
    ],
    Maintenance: [
        { icon: Home,          label: 'Dashboard',   path: '/maintenance'            },
        { icon: Wrench,        label: 'My Requests', path: '/maintenance/requests'   },
    ],
};

export default function Sidebar({ activePath }) {
    const { user, logout } = useAuth();
    const items = NAV_ITEMS[user?.role] || [];

    return (
        <aside className="sidebar">
            <div className="sidebar-logo">
                <h2>✦ Grand Horizon</h2>
                <p>Hotel Management</p>
            </div>

            <nav className="sidebar-nav">
                {items.map(item => {
                    const Icon = item.icon;
                    const isActive = activePath === item.path ||
                        (activePath?.startsWith(item.path) && item.path !== '/');
                    return (
                        <a
                            key={item.path}
                            href={item.path}
                            className={`nav-item${isActive ? ' active' : ''}`}
                        >
                            <Icon size={18} />
                            {item.label}
                        </a>
                    );
                })}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <div style={{
                        width: 36, height: 36, borderRadius: '50%',
                        background: 'rgba(201,168,76,0.2)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'var(--gold)', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0,
                    }}>
                        {user?.name?.charAt(0)}
                    </div>
                    <div className="sidebar-user-info">
                        <div className="name">{user?.name}</div>
                        <div className="role">{user?.role}</div>
                    </div>
                    <button
                        onClick={logout}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
                        title="Logout"
                    >
                        <LogOut size={16} />
                    </button>
                </div>
            </div>
        </aside>
    );
}
