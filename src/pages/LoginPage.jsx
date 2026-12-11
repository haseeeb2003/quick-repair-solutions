import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import ListenButton from '../components/ListenButton';

export default function LoginPage() {
  const { login, notify } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect');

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
      notify(`Welcome back, ${loggedInUser.fullName}`);
      if (redirectTo && redirectTo.startsWith('/')) {
        navigate(redirectTo, { replace: true });
      } else if (loggedInUser.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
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
    <div className="qrs-container" style={{ padding: '56px 20px', maxWidth: '460px' }}>
      <div className="qrs-card" style={{ padding: '36px 32px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
          }}
        >
          <span className="eyebrow">Sign In</span>
          <ListenButton text="Enter your mobile phone number or email address, then enter your password and tap Log In." />
        </div>

        <h1 style={{ fontSize: '26px', fontWeight: 700, marginBottom: '6px' }}>
          Welcome back
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', marginBottom: '22px' }}>
          Craftsmen can sign in directly with their <strong>03XX-XXXXXXX</strong> mobile number.
        </p>

        {/* Quiet Demo Switcher */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-stone)',
            border: '1px solid var(--border-hairline)',
            marginBottom: '20px'
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--ink-tertiary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Demo Quick Fill
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button
              type="button"
              onClick={() => quickFill('03001110004')}
              className="btn btn-secondary btn-sm"
            >
              Provider Ahmed
            </button>
            <button
              type="button"
              onClick={() => quickFill('ali.client@qrs.pk')}
              className="btn btn-secondary btn-sm"
            >
              Client Ali
            </button>
            <button
              type="button"
              onClick={() => quickFill('admin@qrs.pk')}
              className="btn btn-secondary btn-sm"
            >
              Admin
            </button>
          </div>
        </div>

        {error && (
          <div
            style={{
              padding: '11px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--danger-soft)',
              color: 'var(--danger)',
              fontWeight: 500,
              fontSize: '13.5px',
              marginBottom: '16px'
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label className="form-label" htmlFor="login-id">
              Mobile number or email
            </label>
            <input
              id="login-id"
              type="text"
              className="form-input"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="03001110004 or email"
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="login-pass">
                Password or PIN
              </label>
              <Link
                to="/forgot-password"
                style={{ fontSize: '12.5px', fontWeight: 500, color: 'var(--ink-tertiary)', marginBottom: '6px' }}
              >
                Forgot password?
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
                placeholder="Enter password"
                style={{ paddingRight: '42px' }}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                aria-label="Toggle password visibility"
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '13px',
                  color: 'var(--ink-tertiary)'
                }}
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ marginTop: '4px' }}>
            <span>{loading ? 'Signing in...' : 'Continue'}</span>
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '22px', fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
          Don’t have an account?{' '}
          <Link
            to={redirectTo ? `/signup?redirect=${encodeURIComponent(redirectTo)}` : '/signup'}
            style={{ color: 'var(--ink-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: '3px' }}
          >
            Sign up free
          </Link>
        </p>
      </div>
    </div>
  );
}
