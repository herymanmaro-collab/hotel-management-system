// src/components/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, roles }) => {
    const { user, loading } = useAuth();

    if (loading) return (
        <div style={{
            display:'flex', alignItems:'center', justifyContent:'center',
            height:'100vh', background:'#0a0a0f', color:'#c9a84c',
            fontSize:'1.2rem', fontFamily:'Georgia, serif',
        }}>
            Loading…
        </div>
    );

    if (!user) return <Navigate to="/login" replace />;

    if (roles && !roles.includes(user.role)) {
        return <Navigate to="/unauthorized" replace />;
    }

    return children;
};

export default ProtectedRoute;
