import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Sun, Moon, Bell, User, LogOut, Compass, PlusCircle, Shield, Check, MessageSquare } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { notifications, markAsRead, clearNotifications } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <Compass className="logo-icon animate-float" />
          <span>CarPool</span>
        </Link>

        {user && (
          <div className="navbar-links">
            <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
              <Compass size={18} />
              <span>Search Rides</span>
            </Link>
            {user.role === 'driver' && (
              <Link to="/post-ride" className={`nav-link ${location.pathname === '/post-ride' ? 'active' : ''}`}>
                <PlusCircle size={18} />
                <span>Post Ride</span>
              </Link>
            )}
            <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
              <User size={18} />
              <span>Dashboard</span>
            </Link>
            {user.role === 'admin' && (
              <Link to="/admin" className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}>
                <Shield size={18} />
                <span>Admin</span>
              </Link>
            )}
          </div>
        )}

        <div className="navbar-actions">
          {/* Theme Toggle */}
          <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle Theme">
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {user && (
            <>
              {/* Notifications Dropdown */}
              <div className="dropdown-container">
                <button className="icon-btn relative" onClick={() => setShowNotifDropdown(!showNotifDropdown)}>
                  <Bell size={20} />
                  {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
                </button>

                {showNotifDropdown && (
                  <div className="dropdown-menu notifications-menu glass-card">
                    <div className="dropdown-header">
                      <h3>Notifications</h3>
                      {notifications.length > 0 && (
                        <button className="clear-btn" onClick={clearNotifications}>Clear all</button>
                      )}
                    </div>
                    <div className="dropdown-list">
                      {notifications.length === 0 ? (
                        <div className="empty-notif">No new notifications</div>
                      ) : (
                        notifications.map((n) => (
                          <div 
                            key={n.id} 
                            className={`notif-item ${!n.read ? 'unread' : ''}`}
                            onClick={() => {
                              markAsRead(n.id);
                              setShowNotifDropdown(false);
                              if (n.rideId) navigate(`/rides/${n.rideId}`);
                            }}
                          >
                            <div className="notif-icon">
                              {n.type === 'BOOKING_REQUEST' && <PlusCircle size={16} className="text-warning" />}
                              {n.type === 'BOOKING_UPDATE' && <Check size={16} className="text-success" />}
                              {n.type === 'PAYMENT_RECEIVED' && <Check size={16} className="text-success" />}
                              {n.type === 'RIDE_STATUS_CHANGE' && <MessageSquare size={16} className="text-primary" />}
                            </div>
                            <div className="notif-content">
                              <h4 className="notif-title">{n.title}</h4>
                              <p className="notif-text">{n.message}</p>
                              <span className="notif-time">{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Dropdown */}
              <div className="dropdown-container">
                <button className="profile-trigger" onClick={() => setShowUserDropdown(!showUserDropdown)}>
                  <div className="avatar-placeholder">{user.name.charAt(0).toUpperCase()}</div>
                  <span className="user-name">{user.name}</span>
                </button>

                {showUserDropdown && (
                  <div className="dropdown-menu user-menu glass-card">
                    <div className="user-info-section">
                      <p className="user-menu-name">{user.name}</p>
                      <p className="user-menu-email">{user.email}</p>
                      <span className="badge badge-primary">{user.role}</span>
                    </div>
                    <hr />
                    <button className="dropdown-item" onClick={() => { setShowUserDropdown(false); navigate('/dashboard'); }}>
                      <User size={16} />
                      <span>My Profile</span>
                    </button>
                    <button className="dropdown-item text-danger" onClick={handleLogout}>
                      <LogOut size={16} />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {!user && location.pathname !== '/login' && (
            <Link to="/login" className="btn btn-primary">Sign In</Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
