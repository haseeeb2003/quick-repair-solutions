import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';
import './signup.css';

function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phoneNumber: '',
    profession: '',
    skills: ''
  });
  const [userType, setUserType] = useState('user');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const isFormValid = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return (
      formData.fullName &&
      emailRegex.test(formData.email) &&
      formData.password.length >= 6 &&
      phoneRegex.test(formData.phoneNumber) &&
      (userType !== 'provider' || (formData.profession && formData.skills))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid()) {
      setError('Please fill all required fields correctly');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:5000/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          password: formData.password,
          phoneNumber: formData.phoneNumber,
          role: userType === 'provider' ? 'serviceProvider' : 'user',
          ...(userType === 'provider' && {
            profession: formData.profession,
            skills: formData.skills
          })
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Registration failed');

      const { success, error } = await login(formData.email, formData.password);
      if (!success) throw new Error(error || 'Auto-login failed');

      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="signup-container">
      <div className="signup-form-container">
        <div className="signup-form">
          <div className="logo-container">
            <Link to="home">
            <img src="Images/logo.png.png" alt="Logo" className="logo" />
            </Link>
          </div>
          <h1 className="welcome-title">Create your account</h1>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              name="fullName"
              className="signup-form-input"
              placeholder="Full Name"
              value={formData.fullName}
              onChange={handleChange}
              required
            />

            <input
              type="email"
              name="email"
              className="signup-form-input"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <div className="password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                className="signup-form-input"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <button 
                type="button" 
                className="toggle-password-btn"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <input
              type="tel"
              name="phoneNumber"
              className="signup-form-input"
              placeholder="Phone Number"
              value={formData.phoneNumber}
              onChange={handleChange}
              required
            />

            <select 
              className="user-type-selector"
              value={userType} 
              onChange={(e) => setUserType(e.target.value)}
            >
              <option value="user">User</option>
              <option value="provider">Service Provider</option>
            </select>

            {userType === 'provider' && (
              <>
                <input
                  type="text"
                  name="profession"
                  className="signup-form-input"
                  placeholder="Profession"
                  value={formData.profession}
                  onChange={handleChange}
                  required={userType === 'provider'}
                />

                <input
                  type="text"
                  name="skills"
                  className="signup-form-input"
                  placeholder="Skills (comma separated)"
                  value={formData.skills}
                  onChange={handleChange}
                  required={userType === 'provider'}
                />
              </>
            )}

            <button 
              type="submit" 
              className="signup-btn"
              disabled={loading || !isFormValid()}
            >
              {loading ? 'Signing Up...' : 'Sign Up'}
            </button>
          </form>

          <p className="login-text">
            Already have an account? 
            <span 
              onClick={() => navigate('/login')}
              className="login-link"
            >
              Log in
            </span>
          </p>
        </div>
      </div>

      <div className="signup-image-container">
        <img 
          src="/Images/loginside.webp" 
          alt="Background" 
          className="signup-image" 
        />
        <div className="image-text-container">
          <p className="image-text">Join our community today</p>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;