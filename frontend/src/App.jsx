// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login        from './pages/Login';
import Register     from './pages/Register';
import Unauthorized from './pages/Unauthorized';

// Guest
import GuestDashboard from './pages/guest/GuestDashboard';
import SearchRooms    from './pages/guest/SearchRooms';

// Receptionist
import ReceptionistDashboard from './pages/receptionist/ReceptionistDashboard';

// Housekeeper
import HousekeeperDashboard from './pages/housekeeper/HousekeeperDashboard';

// Manager
import ManagerDashboard from './pages/manager/ManagerDashboard';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers     from './pages/admin/AdminUsers';

// Accountant
import AccountantDashboard from './pages/accountant/AccountantDashboard';

// Maintenance
import MaintenanceDashboard from './pages/maintenance/MaintenanceDashboard';

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        style: {
                            background: '#13131a',
                            color: '#e8e8f0',
                            border: '1px solid #2a2a38',
                            fontFamily: 'DM Sans, sans-serif',
                        },
                        success: { iconTheme: { primary: '#2ecc71', secondary: '#13131a' } },
                        error:   { iconTheme: { primary: '#e74c3c', secondary: '#13131a' } },
                    }}
                />
                <Routes>
                    {/* Public */}
                    <Route path="/login"        element={<Login />} />
                    <Route path="/register"     element={<Register />} />
                    <Route path="/unauthorized" element={<Unauthorized />} />
                    <Route path="/"             element={<Navigate to="/login" replace />} />

                    {/* Guest */}
                    <Route path="/guest" element={
                        <ProtectedRoute roles={['Guest']}>
                            <GuestDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/guest/search" element={
                        <ProtectedRoute roles={['Guest']}>
                            <SearchRooms />
                        </ProtectedRoute>
                    } />
                    <Route path="/guest/bookings" element={
                        <ProtectedRoute roles={['Guest']}>
                            <GuestDashboard />
                        </ProtectedRoute>
                    } />

                    {/* Receptionist */}
                    <Route path="/receptionist" element={
                        <ProtectedRoute roles={['Receptionist']}>
                            <ReceptionistDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/receptionist/bookings" element={
                        <ProtectedRoute roles={['Receptionist']}>
                            <ReceptionistDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/receptionist/checkin" element={
                        <ProtectedRoute roles={['Receptionist']}>
                            <ReceptionistDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/receptionist/rooms" element={
                        <ProtectedRoute roles={['Receptionist']}>
                            <ReceptionistDashboard />
                        </ProtectedRoute>
                    } />

                    {/* Housekeeper */}
                    <Route path="/housekeeper" element={
                        <ProtectedRoute roles={['Housekeeper']}>
                            <HousekeeperDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/housekeeper/tasks" element={
                        <ProtectedRoute roles={['Housekeeper']}>
                            <HousekeeperDashboard />
                        </ProtectedRoute>
                    } />

                    {/* Manager */}
                    <Route path="/manager" element={
                        <ProtectedRoute roles={['Manager']}>
                            <ManagerDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/manager/staff" element={
                        <ProtectedRoute roles={['Manager']}>
                            <AdminUsers />
                        </ProtectedRoute>
                    } />
                    <Route path="/manager/reports" element={
                        <ProtectedRoute roles={['Manager']}>
                            <AccountantDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/manager/housekeeping" element={
                        <ProtectedRoute roles={['Manager']}>
                            <HousekeeperDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/manager/maintenance" element={
                        <ProtectedRoute roles={['Manager']}>
                            <MaintenanceDashboard />
                        </ProtectedRoute>
                    } />

                    {/* Admin */}
                    <Route path="/admin" element={
                        <ProtectedRoute roles={['Administrator']}>
                            <AdminDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/users" element={
                        <ProtectedRoute roles={['Administrator']}>
                            <AdminUsers />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/reports" element={
                        <ProtectedRoute roles={['Administrator']}>
                            <AccountantDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/rooms" element={
                        <ProtectedRoute roles={['Administrator']}>
                            <AdminDashboard />
                        </ProtectedRoute>
                    } />

                    {/* Accountant / Cashier */}
                    <Route path="/accountant" element={
                        <ProtectedRoute roles={['Accountant','Cashier','Administrator','Manager']}>
                            <AccountantDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/accountant/reports" element={
                        <ProtectedRoute roles={['Accountant','Cashier','Administrator','Manager']}>
                            <AccountantDashboard />
                        </ProtectedRoute>
                    } />

                    {/* Maintenance */}
                    <Route path="/maintenance" element={
                        <ProtectedRoute roles={['Maintenance']}>
                            <MaintenanceDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/maintenance/requests" element={
                        <ProtectedRoute roles={['Maintenance']}>
                            <MaintenanceDashboard />
                        </ProtectedRoute>
                    } />

                    {/* Catch-all */}
                    <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}
