import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Signup from './pages/Signup';
import './App.css';

import AdminDashboard from './pages/AdminDashboard';
import StoreOwnerDashboard from './pages/StoreOwnerDashboard';
import UserDashboard from './pages/UserDashboard';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  
  return children;
};

const Dashboard = () => {
  const { user, logout } = useAuth();
  
  let DashboardContent = null;
  if (user?.role === 'ADMIN') DashboardContent = <AdminDashboard />;
  else if (user?.role === 'STORE_OWNER') DashboardContent = <StoreOwnerDashboard />;
  else DashboardContent = <UserDashboard />;

  return (
    <div className="container" style={{ marginTop: '40px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1>Dashboard ({user?.role})</h1>
        <button className="btn" onClick={logout} style={{ width: 'auto' }}>Logout</button>
      </div>
      <p style={{ marginBottom: '32px' }}>Welcome, {user?.name}</p>
      {DashboardContent}
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
