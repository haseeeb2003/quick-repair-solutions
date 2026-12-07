import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import ListenButton from '../components/ListenButton';

export default function LoginPage() {
  const { login, notify } = useApp();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const loggedInUser = await login(identifier, password);
      notify(`Welcome back, ${loggedInUser.fullName}!`);
      if (loggedInUser.role === 'laborer' || loggedInUser.role === 'admin') {
        navigate('/dashboard');
      } else {
        navigate('/explore');
      }
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (idVal) => {
    setIdentifier(idVal);
    setPassword('Password123');
    setError('');
  };

  return (
    <div className="qrs-container" style={{ padding: '42px 20px', maxWidth: '520px' }}>
      <div className="qrs-card" style={{ padding: '32px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
          }}
        >
          <span className="badge badge-green">Mobile Number or Email Login</span>
          <ListenButton text="Enter your mobile phone number or email address, then enter your password and tap Log In." />
        </div>

        <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '6px' }}>
          Log In to Quick Repair
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--qrs-muted)', marginBottom: '20px' }}>
          Skilled Ustads can log in directly with their <strong>03XX-XXXXXXX</strong> mobile number.
        </p>

        {/* Demo Quick-Fill Helper Pills for Easy Evaluation */}
        <div
          style={{
            padding: '12px',
            borderRadius: '12px',
            background: 'var(--qrs-green-tint)',
            border: '1px solid var(--qrs-green-border)',
            marginBottom: '18px'
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--qrs-ink)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Zap size={13} color="var(--qrs-green)" />
            <span>1-Tap Test Accounts (Password: Password123)</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button
              type="button"
              onClick={() => quickFill('03001110004')}
              className="btn btn-ghost btn-sm"
            >
              Ustad Ahmed (Phone)
            </button>
            <button
              type="button"
              onClick={() => quickFill('ali.client@qrs.pk')}
              className="btn btn-ghost btn-sm"
            >
              Client Ali
            </button>
            <button
              type="button"
              onClick={() => quickFill('admin@qrs.pk')}
              className="btn btn-ghost btn-sm"
            >
              Admin
            </button>
          </div>
        </div>

        {error && (
          <div
            style={{
              padding: '11px 14px',
              borderRadius: '10px',
              background: 'var(--qrs-danger-soft)',
              color: 'var(--qrs-danger)',
              fontWeight: 600,
              fontSize: '13.5px',
              marginBottom: '14px'
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '15px' }}>
          <div>
            <label className="form-label" htmlFor="login-id">
              Mobile Number (03XX-XXXXXXX) or Email *
            </label>
            <input
              id="login-id"
              type="text"
              className="form-input"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. 03001110004 or ali.client@qrs.pk"
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="login-pass">
                Password / PIN *
              </label>
              <Link
                to="/forgot-password"
                style={{ fontSize: '13px', fontWeight: 600, color: 'var(--qrs-green)', marginBottom: '6px' }}
              >
                Forgot Password?
              </Link>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                id="login-pass"
                type={showPass ? 'text' : 'password'}
                className="form-input"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password or PIN"
                style={{ paddingRight: '44px' }}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                aria-label="Toggle password visibility"
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '12px',
                  border: 'none',
                  background: 'none',
                  color: 'var(--qrs-muted)'
                }}
              >
                {showPass ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-lg">
            <LogIn size={18} />
            <span>{loading ? 'Signing In...' : 'Log In'}</span>
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '18px', fontSize: '14px', color: 'var(--qrs-muted)' }}>
          New to Quick Repair Solutions?{' '}
          <Link to="/signup" style={{ color: 'var(--qrs-green)', fontWeight: 700 }}>
            Create Free Account
          </Link>
        </p>
      </div>
    </div>
  );
}
