import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import HomeSearch from './pages/HomeSearch';
import LoginRegister from './pages/LoginRegister';
import RideDetails from './pages/RideDetails';
import PostRide from './pages/PostRide';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="container" style={{ padding: '60px', display: 'flex', justifyContent: 'center' }}>
        <p>Loading application...</p>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <Navbar />
          <Routes>
            <Route path="/login" element={<LoginRegister />} />
            
            <Route 
              path="/" 
              element={
                <ProtectedRoute>
                  <HomeSearch />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/rides/:id" 
              element={
                <ProtectedRoute>
                  <RideDetails />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/post-ride" 
              element={
                <ProtectedRoute>
                  <PostRide />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/admin" 
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              } 
            />

            {/* Fallback to homepage */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
