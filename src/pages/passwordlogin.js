import React, { useState } from 'react';
import './loginpass.css'; // Your external CSS file

const Login = () => {
  const [username, setUsername] = useState('');

  return (
    <div className="login-page">
      {/* Header */}
      <header className="header">
        i
      </header>

      {/* Main Content */}
      <main className="login-container">
        <div className="login-box">
          
          <h2>Log in to QRS</h2>

          {/* Username Input */}
          <div className="input-group">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username or Email"
              className="input-field"
            />
          </div>

          {/* Continue Button */}
          <button className="btn-primary">Continue</button>

          <div className="text-center">or</div>

          {/* Google Button */}
          <button className="btn-secondary">
            <img
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
              alt="Google"
              className="icon"
            />
            Continue with Google
          </button>

          {/* Apple Button */}
          <button className="btn-secondary">
            Continue with Apple
          </button>

          {/* Sign Up Link */}
          <div className="signup-text">
            <p>Don't have an Upwork account?</p>
            <a href="#" className="link">Sign Up</a>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <p>© 2015 - 2025 Upwork® Global Inc. • <a href="#">Privacy Policy</a> • <a href="#">Cookie Settings</a></p>
      </footer>
    </div>
  );
};

export default Login;
