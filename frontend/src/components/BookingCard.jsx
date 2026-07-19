import React from 'react';
import { Calendar, Clock, CreditCard, X, Check, Star } from 'lucide-react';

const BookingCard = ({ booking, isDriverView, onStatusChange, onPay, onOpenReview }) => {
  const { ride, passenger, seatsBooked, totalPrice, status, paymentStatus } = booking;
  
  if (!ride) return null;

  const formatDateTime = (dateString) => {
    const d = new Date(dateString);
    return {
      date: d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
      time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  };

  const dt = formatDateTime(ride.departureTime);

  const getStatusBadge = (s) => {
    if (s === 'confirmed') return <span className="badge badge-success">confirmed</span>;
    if (s === 'pending') return <span className="badge badge-warning">pending</span>;
    if (s === 'cancelled') return <span className="badge badge-danger">cancelled</span>;
    if (s === 'completed') return <span className="badge badge-primary">completed</span>;
    return <span className="badge badge-primary">{s}</span>;
  };

  const getPaymentBadge = (p) => {
    if (p === 'paid') return <span className="badge badge-success">Paid</span>;
    if (p === 'refunded') return <span className="badge badge-danger">Refunded</span>;
    return <span className="badge badge-warning">Unpaid</span>;
  };

  return (
    <div className="glass-card" style={{ marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Booking ID: #{booking._id.substring(booking._id.length - 8)}
          </span>
          <h3 style={{ fontSize: '1.1rem', marginTop: '4px' }}>
            {ride.origin?.name} ➔ {ride.destination?.name}
          </h3>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {getStatusBadge(status)}
          {getPaymentBadge(paymentStatus)}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', fontSize: '0.9rem', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '12px 0' }}>
        <div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Departure Date</p>
          <p style={{ fontWeight: 500, marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Calendar size={14} /> {dt.date}
          </p>
        </div>
        <div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Departure Time</p>
          <p style={{ fontWeight: 500, marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={14} /> {dt.time}
          </p>
        </div>
        <div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Reserved Seats</p>
          <p style={{ fontWeight: 500, marginTop: '2px' }}>{seatsBooked} Seat(s)</p>
        </div>
        <div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Total Fare</p>
          <p style={{ fontWeight: 600, marginTop: '2px', color: 'var(--accent)' }}>${totalPrice}</p>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          {isDriverView ? (
            <p style={{ fontSize: '0.85rem' }}>
              <strong>Passenger:</strong> {passenger?.name || 'Passenger'} ({passenger?.phone || 'No phone'})
            </p>
          ) : (
            <p style={{ fontSize: '0.85rem' }}>
              <strong>Driver:</strong> {ride.driver?.name || 'Driver'} ({ride.driver?.phone || 'No phone'})
            </p>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {/* Driver specific actions */}
          {isDriverView && status === 'pending' && (
            <>
              <button 
                className="btn btn-success" 
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                onClick={() => onStatusChange(booking._id, 'confirmed')}
              >
                <Check size={14} /> Approve
              </button>
              <button 
                className="btn btn-danger" 
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                onClick={() => onStatusChange(booking._id, 'cancelled')}
              >
                <X size={14} /> Reject
              </button>
            </>
          )}

          {/* Passenger specific actions */}
          {!isDriverView && status === 'confirmed' && paymentStatus === 'unpaid' && (
            <button 
              className="btn btn-primary" 
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => onPay(booking._id)}
            >
              <CreditCard size={14} /> Pay Now
            </button>
          )}

          {/* Cancel option for either */}
          {!isDriverView && (status === 'confirmed' || status === 'pending') && (
            <button 
              className="btn btn-secondary" 
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => onStatusChange(booking._id, 'cancelled')}
            >
              <X size={14} /> Cancel Booking
            </button>
          )}

          {/* Reviews submission */}
          {(status === 'completed' || (status === 'confirmed' && ride.status === 'completed')) && (
            <button 
              className="btn btn-secondary" 
              style={{ padding: '6px 12px', fontSize: '0.8rem', color: 'var(--warning)' }}
              onClick={() => onOpenReview(booking)}
            >
              <Star size={14} /> Rate {isDriverView ? 'Passenger' : 'Driver'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingCard;
