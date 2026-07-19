import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import InteractiveMap from '../components/InteractiveMap';
import { Calendar, Clock, Users, Star, Car, CreditCard, Send, ShieldAlert, MessageSquare } from 'lucide-react';

const RideDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token, API_URL } = useAuth();
  const { socket } = useSocket();

  const [ride, setRide] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Booking form state
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);

  // Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef(null);

  // Load ride details
  const fetchRideDetails = async () => {
    try {
      const res = await fetch(`${API_URL}/rides/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load ride details');
      }
      setRide(data.ride);
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load chat history
  const fetchChatHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/chat/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setChatMessages(data);
      }
    } catch (err) {
      console.warn('Chat history not loaded:', err.message);
    }
  };

  useEffect(() => {
    if (id) {
      fetchRideDetails();
    }
  }, [id]);

  // Socket Connection and Chat Listeners
  useEffect(() => {
    if (socket && id && ride) {
      // Check if user is driver or has booking to authorize chat join
      const isDriver = ride.driver._id.toString() === user._id.toString();
      const hasBooking = bookings.some(b => b.passenger._id.toString() === user._id.toString());
      const isAdmin = user.role === 'admin';

      if (isDriver || hasBooking || isAdmin) {
        socket.emit('joinRide', id);
        fetchChatHistory();

        // Socket listeners
        socket.on('message', (newMessage) => {
          setChatMessages((prev) => [...prev, newMessage]);
        });

        socket.on('rideStatusUpdated', ({ rideId, status }) => {
          if (rideId === id) {
            setRide((prev) => prev ? { ...prev, status } : null);
          }
        });
      }
    }

    return () => {
      if (socket) {
        socket.off('message');
        socket.off('rideStatusUpdated');
      }
    };
  }, [socket, id, ride, bookings, user]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleBookingRequest = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    try {
      const res = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          rideId: id,
          seatsBooked: seatsRequested
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit booking request');
      }
      alert('Booking request submitted to the driver!');
      fetchRideDetails();
    } catch (err) {
      alert(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleRideStatusChange = async (newStatus) => {
    try {
      const res = await fetch(`${API_URL}/rides/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchRideDetails();
      }
    } catch (err) {
      console.error('Failed to change ride status:', err);
    }
  };

  const handleSendChatMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    if (socket) {
      socket.emit('sendMessage', {
        rideId: id,
        senderId: user._id,
        content: chatInput
      });
      setChatInput('');
    }
  };

  // Submit dispute report
  const handleReportRide = async () => {
    const reason = prompt('Please select report reason (e.g. Safety, Conduct, Vehicle details):');
    if (!reason) return;
    const description = prompt('Provide a detailed description of the incident:');
    if (!description) return;

    try {
      const res = await fetch(`${API_URL}/admin/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          reportedUserId: ride.driver._id,
          rideId: id,
          reason,
          description
        })
      });
      if (res.ok) {
        alert('Dispute report submitted. An administrator will review it.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="container" style={{ padding: '60px' }}><p>Loading details...</p></div>;
  if (error) return <div className="container" style={{ padding: '60px' }}><div className="badge badge-danger">{error}</div></div>;
  if (!ride) return null;

  const isDriver = ride.driver._id.toString() === user._id.toString();
  const myBooking = bookings.find(b => b.passenger._id.toString() === user._id.toString());
  const canChat = isDriver || !!myBooking || user.role === 'admin';

  const formatDepartureDate = (dateString) => {
    const d = new Date(dateString);
    return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  };

  const formatDepartureTime = (dateString) => {
    const d = new Date(dateString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="container" style={{ padding: '40px 20px 80px' }}>
      {/* Route Headers */}
      <div className="section-header" style={{ marginBottom: '20px' }}>
        <div>
          <span className={`badge ${ride.status === 'scheduled' ? 'badge-primary' : ride.status === 'active' ? 'badge-warning' : ride.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>
            {ride.status}
          </span>
          <h1 style={{ marginTop: '8px', fontSize: '2rem' }}>{ride.origin.name} to {ride.destination.name}</h1>
        </div>
        {!isDriver && (
          <button className="btn btn-secondary text-danger" onClick={handleReportRide} style={{ border: '1px solid var(--danger-light)', background: 'var(--danger-light)' }}>
            <ShieldAlert size={16} /> Report Ride / Driver
          </button>
        )}
      </div>

      <div className="details-layout">
        {/* Main Details Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Map Viewer */}
          <InteractiveMap originName={ride.origin.name} destinationName={ride.destination.name} />

          {/* Trip Details Card */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>Trip Overview</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px', marginBottom: '20px' }}>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Departure Date</p>
                <p style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                  <Calendar size={16} /> {formatDepartureDate(ride.departureTime)}
                </p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Departure Time</p>
                <p style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                  <Clock size={16} /> {formatDepartureTime(ride.departureTime)}
                </p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Cost per Seat</p>
                <p style={{ fontWeight: 700, fontSize: '1.4rem', color: 'var(--accent)', marginTop: '2px' }}>
                  ${ride.pricePerSeat}
                </p>
              </div>
            </div>

            {ride.description && (
              <div style={{ background: 'rgba(0,0,0,0.15)', padding: '16px', borderRadius: '8px', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                <strong>Driver Notes:</strong> {ride.description}
              </div>
            )}
          </div>

          {/* Driver & Vehicle Card */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>Driver Profile</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
              <div className="driver-avatar" style={{ width: '48px', height: '48px', fontSize: '1.2rem' }}>
                {ride.driver.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem' }}>{ride.driver.name}</h3>
                <div className="rating-stars" style={{ marginTop: '4px' }}>
                  <Star size={14} fill="currentColor" />
                  <span>{ride.driver.rating || '5.0'} ({ride.driver.ratingCount || 0} reviews)</span>
                </div>
              </div>
            </div>

            {ride.driver.vehicle && (
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h4 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Car size={16} style={{ stroke: 'var(--accent)' }} /> Vehicle Information
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', fontSize: '0.85rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-secondary)' }}>Car Make / Model</span>
                    <p style={{ fontWeight: 500, marginTop: '2px' }}>{ride.driver.vehicle.make} {ride.driver.vehicle.model}</p>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-secondary)' }}>Color</span>
                    <p style={{ fontWeight: 500, marginTop: '2px' }}>{ride.driver.vehicle.color}</p>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-secondary)' }}>License Plate</span>
                    <p style={{ fontWeight: 500, marginTop: '2px', textTransform: 'uppercase' }}>{ride.driver.vehicle.licensePlate}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Side Actions & Chat Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Action booking card */}
          <div className="glass-card">
            {isDriver ? (
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>Manage Ride Status</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {ride.status === 'scheduled' && (
                    <button className="btn btn-warning" style={{ width: '100%' }} onClick={() => handleRideStatusChange('active')}>
                      Start Ride
                    </button>
                  )}
                  {ride.status === 'active' && (
                    <button className="btn btn-success" style={{ width: '100%' }} onClick={() => handleRideStatusChange('completed')}>
                      Complete Ride
                    </button>
                  )}
                  {ride.status !== 'completed' && ride.status !== 'cancelled' && (
                    <button className="btn btn-danger" style={{ width: '100%' }} onClick={() => handleRideStatusChange('cancelled')}>
                      Cancel Ride
                    </button>
                  )}
                  {(ride.status === 'completed' || ride.status === 'cancelled') && (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center' }}>
                      This trip is closed.
                    </p>
                  )}
                </div>
              </div>
            ) : myBooking ? (
              <div style={{ textAlign: 'center' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>Your Booking Details</h3>
                <div style={{ marginBottom: '16px' }}>
                  <span className={`badge ${myBooking.status === 'confirmed' ? 'badge-success' : myBooking.status === 'pending' ? 'badge-warning' : 'badge-danger'}`} style={{ fontSize: '0.85rem', padding: '6px 12px' }}>
                    {myBooking.status === 'confirmed' ? 'Booking Confirmed' : myBooking.status === 'pending' ? 'Pending Approval' : 'Cancelled'}
                  </span>
                </div>
                <p style={{ fontSize: '0.9rem', marginBottom: '8px' }}>Seats booked: <strong>{myBooking.seatsBooked}</strong></p>
                <p style={{ fontSize: '0.9rem', marginBottom: '16px' }}>Total fare: <strong>${myBooking.totalPrice}</strong></p>
                
                {myBooking.status === 'confirmed' && myBooking.paymentStatus === 'unpaid' && (
                  <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => navigate('/dashboard')}>
                    <CreditCard size={16} /> Pay Now (${myBooking.totalPrice})
                  </button>
                )}
                {myBooking.paymentStatus === 'paid' && (
                  <span className="badge badge-success" style={{ width: '100%', padding: '8px', fontSize: '0.8rem', display: 'block', textTransform: 'none' }}>
                    Payment Confirmed (Paid)
                  </span>
                )}
              </div>
            ) : (
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>Reserve Your Seats</h3>
                
                {ride.seatsAvailable === 0 ? (
                  <div className="badge badge-danger" style={{ display: 'block', width: '100%', textTransform: 'none', textAlign: 'center', padding: '10px' }}>
                    No seats available left.
                  </div>
                ) : ride.status !== 'scheduled' ? (
                  <div className="badge badge-warning" style={{ display: 'block', width: '100%', textTransform: 'none', textAlign: 'center', padding: '10px' }}>
                    Cannot book: Ride has already {ride.status}.
                  </div>
                ) : (
                  <form onSubmit={handleBookingRequest} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Select Seats Needed</label>
                      <select className="form-control" value={seatsRequested} onChange={(e) => setSeatsRequested(parseInt(e.target.value, 10))}>
                        {[...Array(ride.seatsAvailable).keys()].map(i => (
                          <option key={i + 1} value={i + 1}>{i + 1} seat(s) - ${ride.pricePerSeat * (i + 1)}</option>
                        ))}
                      </select>
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={bookingLoading}>
                      {bookingLoading ? 'Submitting...' : 'Request Booking'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Real-time Chat Panel */}
          <div className="glass-card chat-panel">
            <div className="chat-header" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={18} style={{ color: 'var(--accent)' }} />
              <h3 style={{ fontSize: '1.05rem' }}>Ride Chatroom</h3>
            </div>

            {canChat ? (
              <>
                <div className="chat-messages">
                  {chatMessages.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.8rem', padding: '30px 10px' }}>
                      No messages yet. Send a hello to coordinate pickup details!
                    </div>
                  ) : (
                    chatMessages.map((msg) => {
                      const isMe = msg.sender._id === user._id || msg.sender === user._id;
                      const senderName = msg.sender.name || (isMe ? user.name : 'User');
                      return (
                        <div key={msg._id} className={`chat-bubble ${isMe ? 'sent' : 'received'}`}>
                          {!isMe && <p className="chat-sender" style={{ fontSize: '0.75rem', color: 'var(--accent)' }}>{senderName}</p>}
                          <p style={{ margin: 0 }}>{msg.content}</p>
                          <div className="chat-meta">
                            <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form onSubmit={handleSendChatMessage} className="chat-input-area">
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Type a message..." 
                    value={chatInput} 
                    onChange={(e) => setChatInput(e.target.value)} 
                    style={{ flex: 1, padding: '8px 12px', fontSize: '0.85rem' }}
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '8px 12px' }}>
                    <Send size={14} />
                  </button>
                </form>
              </>
            ) : (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Chat is reserved for confirmed passengers and the driver.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RideDetails;
