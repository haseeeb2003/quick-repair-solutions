import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/provider.css';

function ServiceProvider() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [provider, setProvider] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState(null);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'user') {
      navigate('/not-authorized');
      return;
    }

    const fetchProvider = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`http://localhost:5000/api/providers/${id}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch provider');
        }
        
        const data = await response.json();
        setProvider(data);
      } catch (err) {
        setError(err.message);
        console.error('Error fetching provider:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProvider();
  }, [id, user, navigate]);

  const handleBooking = async (e) => {
    e.preventDefault();
    
    // Basic validation
    if (!date || !time) {
      setError('Please select both date and time');
      return;
    }

    try {
      setBookingLoading(true);
      setError(null);
      
      const response = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({
          providerId: id,
          date,
          time,
          notes
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Booking failed');
      }

      alert('Booking successful!');
      navigate('/services');
    } catch (err) {
      setError(err.message);
      console.error('Booking failed:', err);
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading provider details...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!provider) return <div>Provider not found</div>;

  return (
    <div className="provider-container">
      <div className="profile-header">
        <img 
          src={provider.photo || '/default-avatar.jpg'} 
          alt={provider.fullName} 
          onError={(e) => {
            e.target.onerror = null; 
            e.target.src = '/default-avatar.jpg';
          }}
        />
        <div className="header-info">
          <h1>{provider.fullName}</h1>
          <p className="profession">{provider.profession}</p>
          <div className="rating">
            ⭐⭐⭐⭐⭐ (5.0)
          </div>
        </div>
      </div>
      
      <div className="provider-content">
        <div className="about-section">
          <h2>About</h2>
          <p>{provider.bio || 'No bio provided'}</p>
          
          <h2>Services</h2>
          <div className="skills-container">
            {provider.skills?.map((skill, index) => (
              <div key={index} className="skill-item">{skill}</div>
            ))}
          </div>
        </div>
        
        <div className="booking-section">
          <h2>Book an Appointment</h2>
          {error && <div className="booking-error">{error}</div>}
          <form onSubmit={handleBooking}>
            <div className="form-group">
              <label>Date:</label>
              <input 
                type="date" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]} // Prevent past dates
                required 
              />
            </div>
            <div className="form-group">
              <label>Time:</label>
              <input 
                type="time" 
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required 
              />
            </div>
            <div className="form-group">
              <label>Notes:</label>
              <textarea 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special requirements..."
                maxLength="500"
              />
            </div>
            <button 
              type="submit" 
              className="book-btn"
              disabled={bookingLoading}
            >
              {bookingLoading ? 'Processing...' : 'Confirm Booking'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ServiceProvider;