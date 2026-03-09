import React from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import { NotificationProvider, NotificationAlerts } from './notifications';
import Login from './Login';
import Users from './Users';
import Repos from './Repos';
import Versions from './Versions';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isLoggedIn } = useAuth();
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function NavBar() {
  const { isLoggedIn, doLogout } = useAuth();

  if (!isLoggedIn) return null;

  return (
    <div style={{ float: 'right' }}>
      <Link to="/users">Users</Link> |{' '}
      <Link to="/repos">Repos</Link> |{' '}
      <Link to="/versions">Versions</Link> |{' '}
      <a href="#" onClick={(e) => { e.preventDefault(); doLogout(); }}>Logout</a>
    </div>
  );
}

function AppContent() {
  return (
    <div className="container">
      <NotificationAlerts />

      <div className="pb-2 mt-4 mb-2 border-bottom">
        <h1>Octobot</h1>
      </div>

      <NavBar />

      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
        <Route path="/repos" element={<ProtectedRoute><Repos /></ProtectedRoute>} />
        <Route path="/versions" element={<ProtectedRoute><Versions /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </NotificationProvider>
  );
}
