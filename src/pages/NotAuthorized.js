import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/notauthorized.css'; // Create this CSS file

function NotAuthorized() {
  const navigate = useNavigate();

  return (
    <div className="not-authorized-container">
      <div className="error-card">
        <h1>403 - Access Denied</h1>
        <p>You don't have permission to access this page.</p>
        <div className="action-buttons">
          <button onClick={() => navigate(-1)}>Go Back</button>
          <button onClick={() => navigate('/')}>Return Home</button>
        </div>
      </div>
    </div>
  );
}

export default NotAuthorized;