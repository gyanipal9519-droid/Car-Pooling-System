import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Users, Star } from 'lucide-react';

const RideCard = ({ ride }) => {
  const formatDepartureDate = (dateString) => {
    const d = new Date(dateString);
    return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const formatDepartureTime = (dateString) => {
    const d = new Date(dateString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="ride-card glass-card">
      <div className="ride-card-header">
        <div className="driver-info">
          <div className="driver-avatar">
            {ride.driver?.name?.charAt(0).toUpperCase() || 'D'}
          </div>
          <div className="driver-name-rating">
            <h4>{ride.driver?.name || 'Driver'}</h4>
            <div className="rating-stars">
              <Star size={14} fill="currentColor" />
              <span>{ride.driver?.rating || '5.0'} ({ride.driver?.ratingCount || 0} reviews)</span>
            </div>
          </div>
        </div>
        <div className="ride-price">
          <span className="price-amount">${ride.pricePerSeat}</span>
          <span className="price-label">/seat</span>
        </div>
      </div>

      <div className="ride-route">
        <div className="route-point origin">
          <strong>From: </strong> {ride.origin.name}
        </div>
        {ride.waypoints && ride.waypoints.length > 0 && (
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', paddingLeft: '12px' }}>
            + {ride.waypoints.length} waypoint(s)
          </div>
        )}
        <div className="route-point destination">
          <strong>To: </strong> {ride.destination.name}
        </div>
      </div>

      <div className="ride-card-footer">
        <div className="ride-meta">
          <span>
            <Calendar size={14} />
            {formatDepartureDate(ride.departureTime)}
          </span>
          <span>
            <Clock size={14} />
            {formatDepartureTime(ride.departureTime)}
          </span>
          <span>
            <Users size={14} />
            {ride.seatsAvailable} / {ride.totalSeats} seats
          </span>
        </div>
        <Link to={`/rides/${ride._id}`} className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
          Details
        </Link>
      </div>
    </div>
  );
};

export default RideCard;
