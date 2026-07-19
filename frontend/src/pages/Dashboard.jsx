import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import BookingCard from '../components/BookingCard';
import { User, Car, Settings, CreditCard, Star, DollarSign, Calendar, TrendingUp } from 'lucide-react';

const Dashboard = () => {
  const { user, token, updateProfile, API_URL } = useAuth();
  
  // Navigation tabs: 'passenger', 'driver', 'profile'
  const [activeTab, setActiveTab] = useState(user?.role === 'driver' ? 'driver' : 'passenger');
  
  const [bookings, setBookings] = useState([]);
  const [driverBookings, setDriverBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Profile Edit fields
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [make, setMake] = useState(user?.vehicle?.make || '');
  const [model, setModel] = useState(user?.vehicle?.model || '');
  const [year, setYear] = useState(user?.vehicle?.year || '');
  const [licensePlate, setLicensePlate] = useState(user?.vehicle?.licensePlate || '');
  const [color, setColor] = useState(user?.vehicle?.color || '');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  
  // Review Modal state
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch passenger bookings
      const passengerRes = await fetch(`${API_URL}/bookings/passenger`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (passengerRes.ok) {
        const passengerData = await passengerRes.json();
        setBookings(passengerData);
      }

      // Fetch driver bookings (if applicable)
      if (user?.role === 'driver' || user?.role === 'admin') {
        const driverRes = await fetch(`${API_URL}/bookings/driver`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (driverRes.ok) {
          const driverData = await driverRes.json();
          setDriverBookings(driverData);
        }
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [activeTab, user]);

  const handleBookingStatusChange = async (bookingId, newStatus) => {
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Failed to change booking status:', err);
    }
  };

  const handlePayment = async (bookingId) => {
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ paymentMethodId: 'pm_card_visa' })
      });
      if (res.ok) {
        alert('Payment successful!');
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Payment failed:', err);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileSuccess('');
    setProfileError('');
    try {
      const profileData = {
        name,
        phone,
        // If registering vehicle, automatically upgrades role to 'driver'
        role: make ? 'driver' : user.role,
        vehicle: make ? { make, model, year: parseInt(year, 10), licensePlate, color } : undefined
      };
      await updateProfile(profileData);
      setProfileSuccess('Profile updated successfully!');
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile');
    }
  };

  const handleOpenReview = (booking) => {
    setReviewBooking(booking);
    setRating(5);
    setComment('');
    setReviewError('');
    setReviewSuccess('');
    setShowReviewModal(true);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');

    // Determine who we are reviewing
    const isDriverReviewing = reviewBooking.ride.driver.toString() === user._id.toString();
    const revieweeId = isDriverReviewing ? reviewBooking.passenger._id : reviewBooking.ride.driver._id;

    try {
      const res = await fetch(`${API_URL}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          rideId: reviewBooking.ride._id,
          revieweeId,
          rating,
          comment
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit review');
      }

      setReviewSuccess('Review submitted successfully!');
      setTimeout(() => {
        setShowReviewModal(false);
      }, 1500);
    } catch (err) {
      setReviewError(err.message);
    }
  };

  // Stats calculation
  const totalPassengerTrips = bookings.length;
  const totalSpent = bookings.filter(b => b.paymentStatus === 'paid').reduce((acc, b) => acc + b.totalPrice, 0);
  const totalDriverTrips = driverBookings.filter(b => b.status === 'confirmed' || b.status === 'completed').length;
  const totalEarnings = driverBookings.filter(b => b.paymentStatus === 'paid' && b.status !== 'cancelled').reduce((acc, b) => acc + b.totalPrice, 0);

  return (
    <div className="container" style={{ padding: '40px 20px 80px' }}>
      <h1 style={{ fontSize: '1.8rem', marginBottom: '24px' }}>Welcome back, {user?.name}!</h1>

      <div className="dashboard-grid">
        {/* Sidebar Nav */}
        <div className="sidebar-menu glass-card">
          <button className={`sidebar-btn ${activeTab === 'passenger' ? 'active' : ''}`} onClick={() => setActiveTab('passenger')}>
            <TrendingUp size={16} /> Passenger Panel
          </button>
          
          {(user?.role === 'driver' || user?.role === 'admin') && (
            <button className={`sidebar-btn ${activeTab === 'driver' ? 'active' : ''}`} onClick={() => setActiveTab('driver')}>
              <Car size={16} /> Driver Panel
            </button>
          )}

          <button className={`sidebar-btn ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
            <Settings size={16} /> Edit Profile / Car
          </button>
        </div>

        {/* Dashboard Panels */}
        <div className="dashboard-content">
          {loading ? (
            <p>Loading details...</p>
          ) : (
            <>
              {activeTab === 'passenger' && (
                <div>
                  {/* Passenger Stats */}
                  <div className="stats-grid">
                    <div className="glass-card stat-card">
                      <Calendar size={24} style={{ color: 'var(--accent)' }} />
                      <div className="stat-val">{totalPassengerTrips}</div>
                      <div className="stat-label">Trips Booked</div>
                    </div>
                    <div className="glass-card stat-card">
                      <DollarSign size={24} style={{ color: 'var(--success)' }} />
                      <div className="stat-val">${totalSpent}</div>
                      <div className="stat-label">Total Spent</div>
                    </div>
                    <div className="glass-card stat-card">
                      <Star size={24} style={{ color: 'var(--warning)' }} />
                      <div className="stat-val">{user?.rating || '5.0'}</div>
                      <div className="stat-label">My Rating</div>
                    </div>
                  </div>

                  <h2 style={{ fontSize: '1.3rem', marginBottom: '16px' }}>My Booked Rides</h2>
                  {bookings.length === 0 ? (
                    <div className="glass-card" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      You haven't booked any rides yet.
                    </div>
                  ) : (
                    bookings.map(b => (
                      <BookingCard 
                        key={b._id} 
                        booking={b} 
                        isDriverView={false} 
                        onStatusChange={handleBookingStatusChange} 
                        onPay={handlePayment} 
                        onOpenReview={handleOpenReview} 
                      />
                    ))
                  )}
                </div>
              )}

              {activeTab === 'driver' && (
                <div>
                  {/* Driver Stats */}
                  <div className="stats-grid">
                    <div className="glass-card stat-card">
                      <Calendar size={24} style={{ color: 'var(--accent)' }} />
                      <div className="stat-val">{totalDriverTrips}</div>
                      <div className="stat-label">Trips Operated</div>
                    </div>
                    <div className="glass-card stat-card">
                      <DollarSign size={24} style={{ color: 'var(--success)' }} />
                      <div className="stat-val">${totalEarnings}</div>
                      <div className="stat-label">Driver Earnings</div>
                    </div>
                    <div className="glass-card stat-card">
                      <Star size={24} style={{ color: 'var(--warning)' }} />
                      <div className="stat-val">{user?.rating || '5.0'}</div>
                      <div className="stat-label">Rating as Driver</div>
                    </div>
                  </div>

                  <h2 style={{ fontSize: '1.3rem', marginBottom: '16px' }}>Ride Requests</h2>
                  {driverBookings.length === 0 ? (
                    <div className="glass-card" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      No passengers have booked your rides yet.
                    </div>
                  ) : (
                    driverBookings.map(b => (
                      <BookingCard 
                        key={b._id} 
                        booking={b} 
                        isDriverView={true} 
                        onStatusChange={handleBookingStatusChange} 
                        onOpenReview={handleOpenReview} 
                      />
                    ))
                  )}
                </div>
              )}

              {activeTab === 'profile' && (
                <div className="glass-card">
                  <h2 style={{ fontSize: '1.3rem', marginBottom: '20px' }}>Manage Profile & Vehicle Info</h2>

                  {profileSuccess && (
                    <div className="badge badge-success" style={{ width: '100%', padding: '10px', borderRadius: '6px', marginBottom: '16px', textTransform: 'none', textAlign: 'center', display: 'block' }}>
                      {profileSuccess}
                    </div>
                  )}
                  {profileError && (
                    <div className="badge badge-danger" style={{ width: '100%', padding: '10px', borderRadius: '6px', marginBottom: '16px', textTransform: 'none', textAlign: 'center', display: 'block' }}>
                      {profileError}
                    </div>
                  )}

                  <form onSubmit={handleProfileUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Display Name</label>
                        <input type="text" className="form-control" value={name} onChange={(e) => setName(e.target.value)} required />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Phone Number</label>
                        <input type="text" className="form-control" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px', marginTop: '10px' }}>
                      <h3 style={{ fontSize: '1.1rem', color: 'var(--accent)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Car size={18} /> Driver Vehicle Details
                      </h3>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        Completing vehicle details automatically enables your Driver status, allowing you to publish rides.
                      </p>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '16px' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label>Make (Brand)</label>
                          <input type="text" className="form-control" placeholder="e.g. Honda" value={make} onChange={(e) => setMake(e.target.value)} />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label>Model</label>
                          <input type="text" className="form-control" placeholder="e.g. Civic" value={model} onChange={(e) => setModel(e.target.value)} />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label>Year</label>
                          <input type="number" className="form-control" placeholder="e.g. 2021" value={year} onChange={(e) => setYear(e.target.value)} />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label>Color</label>
                          <input type="text" className="form-control" placeholder="e.g. Black" value={color} onChange={(e) => setColor(e.target.value)} />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label>License Plate</label>
                          <input type="text" className="form-control" placeholder="e.g. ABC987" value={licensePlate} onChange={(e) => setLicensePlate(e.target.value)} />
                        </div>
                      </div>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }}>
                      Update Profile
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Review Modal */}
      {showReviewModal && reviewBooking && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div className="glass-card" style={{ width: '90%', maxWidth: '450px', padding: '24px' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '12px' }}>
              Submit Rating & Review
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Share your pooling experience. Your feedback keeps the community safe.
            </p>

            {reviewSuccess && <span className="badge badge-success" style={{ width: '100%', marginBottom: '16px', display: 'block', textTransform: 'none' }}>{reviewSuccess}</span>}
            {reviewError && <span className="badge badge-danger" style={{ width: '100%', marginBottom: '16px', display: 'block', textTransform: 'none' }}>{reviewError}</span>}

            <form onSubmit={submitReview} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label>Rating (1 to 5 Stars)</label>
                <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button 
                      key={star} 
                      type="button" 
                      onClick={() => setRating(star)} 
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: star <= rating ? 'var(--warning)' : 'var(--text-secondary)' }}
                    >
                      <Star size={28} fill={star <= rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Review Comment</label>
                <textarea 
                  className="form-control" 
                  rows="3" 
                  placeholder="Tell us about the driver's driving, vehicle cleanliness, or promptness..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Review</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
