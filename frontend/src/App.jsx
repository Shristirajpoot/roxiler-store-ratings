import React, { useState, useCallback } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { getHomePathForRole } from './utils/validation';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Toast from './components/Toast';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminDashboard from './pages/AdminDashboard';
import UserStoresPage from './pages/UserStoresPage';
import OwnerDashboard from './pages/OwnerDashboard';

function AuthenticatedLayout({ children, onToast }) {
  return (
    <div className="app-shell">
      <Navbar onToast={onToast} />
      <main className="main-container">{children}</main>
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuth();
  const [toast, setToast] = useState(null);

  const showToast = useCallback((nextToast) => {
    setToast(nextToast);
  }, []);

  if (loading) {
    return (
      <div className="auth-page">
        <p style={{ color: 'var(--text-muted)' }}>Loading StoreRate...</p>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route
          path="/"
          element={
            user ? (
              <Navigate to={getHomePathForRole(user.role)} replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/login"
          element={
            user ? <Navigate to={getHomePathForRole(user.role)} replace /> : <LoginPage />
          }
        />

        <Route
          path="/signup"
          element={
            user ? <Navigate to={getHomePathForRole(user.role)} replace /> : <SignupPage />
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
              <AuthenticatedLayout onToast={showToast}>
                <AdminDashboard onToast={showToast} />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/stores"
          element={
            <ProtectedRoute allowedRoles={['NORMAL_USER']}>
              <AuthenticatedLayout onToast={showToast}>
                <UserStoresPage onToast={showToast} />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner"
          element={
            <ProtectedRoute allowedRoles={['STORE_OWNER']}>
              <AuthenticatedLayout onToast={showToast}>
                <OwnerDashboard onToast={showToast} />
              </AuthenticatedLayout>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
