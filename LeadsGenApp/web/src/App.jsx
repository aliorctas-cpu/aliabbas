import React from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import Logs from './pages/Logs';
import Tools from './pages/Tools';
import GeoLeadFinder from './pages/tools/GeoLeadFinder';
import InstagramAudienceFinder from './pages/tools/InstagramAudienceFinder';
import Login from './pages/Login';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';
import Profile from './pages/Profile';
import UsersList from './pages/admin/Users';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import ProtectedRoute from './components/ProtectedRoute';

const Layout = ({ children }) => {
  const location = useLocation();
  const getTitle = (path) => {
    if (path.includes('dashboard')) return 'Dashboard';
    if (path.startsWith('/leads')) return 'Leads Manager';
    if (path.startsWith('/tools')) return 'Tool Library';
    if (path.startsWith('/logs')) return 'System Logs';
    return 'LeadForge';
  };

  return (
    <div className="flex bg-slate-50 text-brand-dark font-sans relative">
      <Sidebar />
      <div className="flex-1 w-full ml-0 min-h-screen flex flex-col transition-all duration-300">
        <Topbar title={getTitle(location.pathname)} />
        <main className="flex-1 p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

import { api } from './services/api';

function App() {
  React.useEffect(() => {
    // Auto-sync on app open if logged in
    const token = localStorage.getItem('token');
    if (token) {
      // console.log("App Open: Triggering Auto-Sync...");
      api.syncLeads().catch(err => {
        console.error("Auto-Sync Failed:", err);
      });
    }
  }, []);

  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Protected Routes */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          <Route path="/admin/dashboard" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout><Dashboard /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/user/dashboard" element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Layout><Dashboard /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/dashboard" element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Layout><Dashboard /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/leads" element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Layout><Leads /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/tools" element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Layout><Tools /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/tools/geo-lead-finder" element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Layout><GeoLeadFinder /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/tools/instagram-audience-finder" element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Layout><InstagramAudienceFinder /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/logs" element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Layout><Logs /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/users" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout><UsersList /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Layout><Profile /></Layout>
            </ProtectedRoute>
          } />

        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
