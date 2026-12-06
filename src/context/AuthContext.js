import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  // Simplified login – no token, just basic login response
  const login = async (email, password) => {
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Login failed');
      }

      const userData = await response.json();
      setUser(userData);
      localStorage.setItem('authData', JSON.stringify(userData));

      // Redirect based on user role after successful login
      if (userData && userData.role === 'user') {
        navigate('/services');
      } else {
        navigate('/dashboard');
      }

      return { success: true };
    } catch (err) {
      console.error('Login error:', err.message);
      return { success: false, error: err.message };
    }
  };

  // Basic auth check on load
  useEffect(() => {
    const storedData = localStorage.getItem('authData');
    if (storedData) {
      try {
        setUser(JSON.parse(storedData));
      } catch {
        localStorage.removeItem('authData');
      }
    }
  }, []);

  const logout = () => {
    localStorage.removeItem('authData');
    setUser(null);
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};