import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();

    if (loading) return <div className="p-8 text-center text-slate-500">Loading auth...</div>;

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // Redirect to their default dashboard if unauthorized
        const redirect = user.role === 'admin' ? '/admin/dashboard' : '/user/dashboard';
        return <Navigate to={redirect} replace />;
    }

    return children;
};

export default ProtectedRoute;
