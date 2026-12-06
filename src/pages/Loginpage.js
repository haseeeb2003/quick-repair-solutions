import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';
import './loginstyle.css';

function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const { loginWithGoogle } = useAuth();

  const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
    
        try {
          const { success, error } = await login(formData.email, formData.password);
          if (!success) throw new Error(error);
          // REMOVE THIS LINE: navigate('/dashboard');
        } catch (err) {
          setError(err.message || 'Login failed');
        } finally {
          setLoading(false);
        }
      };

  return (
    <div className="login-container">
      <div className="login-form-container">
        <div className="login-form">
         
         <div className="logo-container">
          <Link to="/home">
            <img src="Images/logo.png.png" alt="Logo" className="logo" />
          </Link>
          </div>
          <h1>Welcome back</h1>

         

          {error && <div className="error-message">{error}</div>}

          <form className='login-form' onSubmit={handleLogin}>
            <input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required
            />

           <div className="password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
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


           <div className="auth-remember-forgot">
            <label className="auth-remember-label">
              <input
                type="checkbox"
                checked={formData.rememberMe}
                onChange={(e) =>
                  setFormData({ ...formData, rememberMe: e.target.checked })
                }
              />
              <span>Remember me</span>
            </label>
            <button
              type="button"
              className="auth-forgot-btn"
              onClick={() => navigate("/forgot-password")}
            >
              Forgot Password?
            </button>
          </div>


            <button 
              type="submit" 
              className="login-btn"
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <p className="signup-text">
            Don't have an account? 
            <button 
              onClick={() => navigate('/signup')}
              className="signup-link"
            >
              Sign up
            </button>
          </p>
        </div>
      </div>

      <div className="login-image-container">
        <img 
          src="/Images/loginside.webp" 
          alt="Background" 
          className="login-image" 
        />
      </div>
    </div>
  );
}

export default LoginPage;