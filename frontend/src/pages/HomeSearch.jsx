import React, { useState, useEffect } from 'react';
import RideCard from '../components/RideCard';
import { useAuth } from '../context/AuthContext';
import { Search, MapPin, Calendar, Users, Car } from 'lucide-react';

const HomeSearch = () => {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [seats, setSeats] = useState(1);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(false);
  const { API_URL } = useAuth();

  const fetchRides = async (searchParams = {}) => {
    setLoading(true);
    try {
      const query = new URLSearchParams(searchParams).toString();
      const res = await fetch(`${API_URL}/rides?${query}`);
      if (res.ok) {
        const data = await res.json();
        setRides(data);
      }
    } catch (error) {
      console.error('Error searching rides:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRides();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = {};
    if (origin) params.origin = origin;
    if (destination) params.destination = destination;
    if (date) params.date = date;
    if (seats) params.seats = seats;
    fetchRides(params);
  };

  return (
    <div className="container">
      <div className="hero-section">
        <h1>Share the Ride, Save the Planet</h1>
        <p>Find affordable carpooling options with trusted drivers, or post a ride to split travel costs.</p>
      </div>

      <div className="search-bar-card glass-card">
        <form onSubmit={handleSearch} className="search-grid">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={12} /> Origin</label>
            <input type="text" className="form-control" placeholder="City or landmark" value={origin} onChange={(e) => setOrigin(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={12} /> Destination</label>
            <input type="text" className="form-control" placeholder="City or landmark" value={destination} onChange={(e) => setDestination(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={12} /> Date</label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={12} /> Seats Needed</label>
            <input type="number" className="form-control" min="1" max="8" value={seats} onChange={(e) => setSeats(parseInt(e.target.value, 10))} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ height: '46px', padding: '0 24px' }}>
            <Search size={18} /> Search
          </button>
        </form>
      </div>

      <div className="search-results-section">
        <div className="section-header">
          <h2>Available Rides ({rides.length})</h2>
        </div>

        {loading ? (
          <div className="flex-center" style={{ padding: '60px' }}>
            <div className="logo-icon" style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'pulseGlow 1.5s infinite' }}>
              <Car size={24} style={{ stroke: 'var(--accent)' }} />
            </div>
          </div>
        ) : rides.length === 0 ? (
          <div className="empty-results glass-card">
            <Car size={48} style={{ stroke: 'var(--text-secondary)', marginBottom: '12px' }} />
            <p>No matching active rides found. Try modifying your search parameters or check back later!</p>
          </div>
        ) : (
          <div className="grid-cols-3">
            {rides.map((ride) => (
              <RideCard key={ride._id} ride={ride} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HomeSearch;
