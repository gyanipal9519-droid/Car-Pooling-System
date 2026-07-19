import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Car, MapPin, Calendar, Clock, DollarSign, Users, AlertCircle } from 'lucide-react';

const cityCoordinates = {
  'san francisco': { lat: 37.7749, lng: -122.4194 },
  'los angeles': { lat: 34.0522, lng: -118.2437 },
  'new york': { lat: 40.7128, lng: -74.0060 },
  'boston': { lat: 42.3601, lng: -71.0589 },
  'chicago': { lat: 41.8781, lng: -87.6298 },
  'seattle': { lat: 47.6062, lng: -122.3321 },
  'miami': { lat: 25.7617, lng: -80.1918 },
  'austin': { lat: 30.2672, lng: -97.7431 }
};

const getCoordsForCity = (cityName) => {
  const cleanName = cityName.trim().toLowerCase();
  if (cityCoordinates[cleanName]) {
    return cityCoordinates[cleanName];
  }
  return {
    lat: 30 + Math.random() * 15,
    lng: -110 + Math.random() * 30
  };
};

const PostRide = () => {
  const { user, token, API_URL } = useAuth();
  const navigate = useNavigate();

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [totalSeats, setTotalSeats] = useState(4);
  const [pricePerSeat, setPricePerSeat] = useState(25);
  const [description, setDescription] = useState('');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const hasVehicle = user && user.vehicle && user.vehicle.licensePlate;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!hasVehicle) {
      setError('Please add vehicle details to your profile first.');
      setLoading(false);
      return;
    }

    try {
      const departureTime = new Date(`${date}T${time}`);
      const originCoords = getCoordsForCity(origin);
      const destCoords = getCoordsForCity(destination);

      const res = await fetch(`${API_URL}/rides`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          origin: { name: origin, ...originCoords },
          destination: { name: destination, ...destCoords },
          departureTime,
          totalSeats,
          pricePerSeat,
          description
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to post ride');
      }

      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '40px 20px 80px' }}>
      <div className="glass-card" style={{ maxWidth: '640px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <Car size={32} style={{ stroke: 'var(--accent)' }} />
          <div>
            <h1 style={{ fontSize: '1.6rem' }}>Post a New Ride</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Create a trip, set your price, and find passengers.</p>
          </div>
        </div>

        {!hasVehicle && (
          <div className="badge badge-warning" style={{ display: 'flex', gap: '8px', alignItems: 'center', padding: '16px', borderRadius: '8px', marginBottom: '24px', width: '100%', textTransform: 'none', lineHeight: 1.4 }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <div>
              <strong>Vehicle Details Required:</strong> You must register a vehicle license plate in your profile before posting a ride. Go to <strong>Dashboard ➔ Profile</strong> to set up your vehicle.
            </div>
          </div>
        )}

        {error && (
          <div className="badge badge-danger" style={{ padding: '12px', borderRadius: '8px', marginBottom: '20px', width: '100%', textTransform: 'none', textAlign: 'center', display: 'block' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={12} /> Origin City</label>
              <input type="text" className="form-control" placeholder="e.g. San Francisco" value={origin} onChange={(e) => setOrigin(e.target.value)} required disabled={!hasVehicle} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={12} /> Destination City</label>
              <input type="text" className="form-control" placeholder="e.g. Los Angeles" value={destination} onChange={(e) => setDestination(e.target.value)} required disabled={!hasVehicle} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={12} /> Departure Date</label>
              <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} required disabled={!hasVehicle} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={12} /> Departure Time</label>
              <input type="time" className="form-control" value={time} onChange={(e) => setTime(e.target.value)} required disabled={!hasVehicle} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={12} /> Seats Available</label>
              <input type="number" className="form-control" min="1" max="8" value={totalSeats} onChange={(e) => setTotalSeats(parseInt(e.target.value, 10))} required disabled={!hasVehicle} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><DollarSign size={12} /> Price per Seat ($)</label>
              <input type="number" className="form-control" min="1" value={pricePerSeat} onChange={(e) => setPricePerSeat(parseInt(e.target.value, 10))} required disabled={!hasVehicle} />
            </div>
          </div>

          <div className="form-group">
            <label>Trip Description / Instructions</label>
            <textarea className="form-control" rows="4" placeholder="Mention route preferences, luggage space limitations, or music rules..." value={description} onChange={(e) => setDescription(e.target.value)} disabled={!hasVehicle}></textarea>
          </div>

          <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }} disabled={loading || !hasVehicle}>
            {loading ? 'Creating...' : 'Publish Ride'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PostRide;
