import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Users, Car, CreditCard, Star, ShieldCheck, HelpCircle } from 'lucide-react';

const AdminDashboard = () => {
  const { user, token, API_URL } = useAuth();
  
  // Tabs: 'stats', 'users', 'reports'
  const [activeTab, setActiveTab] = useState('stats');
  
  const [stats, setStats] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [reportsList, setReportsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Stats
      const statsRes = await fetch(`${API_URL}/admin/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }

      // 2. Users
      const usersRes = await fetch(`${API_URL}/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsersList(usersData);
      }

      // 3. Reports
      const reportsRes = await fetch(`${API_URL}/admin/reports`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (reportsRes.ok) {
        const reportsData = await reportsRes.json();
        setReportsList(reportsData);
      }
    } catch (err) {
      setError('Failed to fetch admin dashboard records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchAdminData();
    }
  }, [user]);

  const handleToggleUserStatus = async (userId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch(`${API_URL}/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchAdminData();
      } else {
        const errData = await res.json();
        alert(errData.message || 'Operation failed');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolveReport = async (reportId) => {
    try {
      const res = await fetch(`${API_URL}/admin/reports/${reportId}/resolve`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        fetchAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="glass-card" style={{ maxWidth: '480px', margin: '0 auto', padding: '40px' }}>
          <ShieldAlert size={48} style={{ color: 'var(--danger)', marginBottom: '16px' }} />
          <h2>Access Denied</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
            You do not have administrative privileges to access this dashboard.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '40px 20px 80px' }}>
      <div className="section-header" style={{ marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={28} style={{ stroke: 'var(--accent)' }} /> Admin Control Panel
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Monitor system metrics, review dispute reports, and moderate user accounts.</p>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Sidebar Nav */}
        <div className="sidebar-menu glass-card">
          <button className={`sidebar-btn ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>
            <Users size={16} /> Platform Stats
          </button>
          <button className={`sidebar-btn ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>
            <Users size={16} /> Manage Users
          </button>
          <button className={`sidebar-btn ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>
            <ShieldAlert size={16} /> Dispute Reports
            {reportsList.filter(r => r.status === 'pending').length > 0 && (
              <span className="badge badge-danger" style={{ marginLeft: 'auto', padding: '2px 6px', fontSize: '0.7rem' }}>
                {reportsList.filter(r => r.status === 'pending').length}
              </span>
            )}
          </button>
        </div>

        {/* Dashboard Content */}
        <div className="dashboard-content">
          {loading ? (
            <p>Loading dashboard records...</p>
          ) : error ? (
            <div className="badge badge-danger" style={{ display: 'block', padding: '12px' }}>{error}</div>
          ) : (
            <>
              {activeTab === 'stats' && stats && (
                <div>
                  <div className="stats-grid">
                    <div className="glass-card stat-card">
                      <Users size={24} style={{ color: 'var(--accent)' }} />
                      <div className="stat-val">{stats.totalUsers}</div>
                      <div className="stat-label">Total Registered Users</div>
                    </div>
                    <div className="glass-card stat-card">
                      <Car size={24} style={{ color: 'var(--accent)' }} />
                      <div className="stat-val">{stats.totalRides}</div>
                      <div className="stat-label">Total Rides Posted</div>
                    </div>
                    <div className="glass-card stat-card">
                      <HelpCircle size={24} style={{ color: 'var(--accent)' }} />
                      <div className="stat-val">{stats.totalBookings}</div>
                      <div className="stat-label">Total Bookings</div>
                    </div>
                    <div className="glass-card stat-card">
                      <CreditCard size={24} style={{ color: 'var(--success)' }} />
                      <div className="stat-val">${stats.totalRevenue}</div>
                      <div className="stat-label">Platform Gross Vol</div>
                    </div>
                  </div>

                  <div className="glass-card">
                    <h2 style={{ fontSize: '1.2rem', marginBottom: '12px' }}>System Overview</h2>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      The platform is currently operating smoothly.
                      There are <strong>{reportsList.filter(r => r.status === 'pending').length}</strong> unresolved dispute reports.
                      You can navigate to the "Manage Users" and "Dispute Reports" tabs to take administrative action.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'users' && (
                <div className="glass-card" style={{ overflowX: 'auto' }}>
                  <h2 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Registered Accounts</h2>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', minWidth: '600px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                        <th style={{ padding: '12px 8px' }}>User</th>
                        <th style={{ padding: '12px 8px' }}>Role</th>
                        <th style={{ padding: '12px 8px' }}>Rating</th>
                        <th style={{ padding: '12px 8px' }}>Status</th>
                        <th style={{ padding: '12px 8px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersList.map((usr) => (
                        <tr key={usr._id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '12px 8px' }}>
                            <div style={{ fontWeight: 600 }}>{usr.name}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{usr.email}</div>
                          </td>
                          <td style={{ padding: '12px 8px' }}>
                            <span className="badge badge-primary">{usr.role}</span>
                          </td>
                          <td style={{ padding: '12px 8px' }}>
                            {usr.rating} ⭐ ({usr.ratingCount} reviews)
                          </td>
                          <td style={{ padding: '12px 8px' }}>
                            <span className={`badge ${usr.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                              {usr.status}
                            </span>
                          </td>
                          <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                            {usr.role !== 'admin' && (
                              <button 
                                className={`btn ${usr.status === 'active' ? 'btn-danger' : 'btn-success'}`}
                                style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                                onClick={() => handleToggleUserStatus(usr._id, usr.status)}
                              >
                                {usr.status === 'active' ? 'Suspend' : 'Unsuspend'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'reports' && (
                <div>
                  <h2 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Incident Reports</h2>
                  {reportsList.length === 0 ? (
                    <div className="glass-card" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      No dispute reports recorded.
                    </div>
                  ) : (
                    reportsList.map((rep) => (
                      <div key={rep._id} className="glass-card" style={{ marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <span className={`badge ${rep.status === 'pending' ? 'badge-danger' : 'badge-success'}`}>
                              {rep.status}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginLeft: '8px' }}>
                              Reported on: {new Date(rep.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          {rep.status === 'pending' && (
                            <button className="btn btn-success" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => handleResolveReport(rep._id)}>
                              Resolve Report
                            </button>
                          )}
                        </div>
                        <div style={{ fontSize: '0.9rem' }}>
                          <p><strong>Reporter:</strong> {rep.reporter.name} ({rep.reporter.email})</p>
                          {rep.reportedUser && (
                            <p style={{ marginTop: '4px' }}>
                              <strong>Reported User:</strong> {rep.reportedUser.name} ({rep.reportedUser.email}) - Current status: <strong>{rep.reportedUser.status}</strong>
                            </p>
                          )}
                          {rep.ride && (
                            <p style={{ marginTop: '4px' }}>
                              <strong>Ride:</strong> {rep.ride.origin.name} ➔ {rep.ride.destination.name} (Driver: {rep.ride.driver?.name})
                            </p>
                          )}
                        </div>
                        <div style={{ padding: '12px', background: 'rgba(0,0,0,0.15)', borderRadius: '6px', fontSize: '0.85rem' }}>
                          <strong style={{ color: 'var(--accent)' }}>Reason: {rep.reason}</strong>
                          <p style={{ marginTop: '4px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{rep.description}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
