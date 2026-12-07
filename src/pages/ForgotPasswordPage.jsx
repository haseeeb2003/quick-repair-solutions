import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';

export default function ForgotPasswordPage() {
  const { setUser, notify } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const res = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { identifier }
      });
      if (res.devResetCode) {
        setDevCode(res.devResetCode);
        setCode(res.devResetCode);
      }
      setStep(2);
      notify('6-digit recovery code generated!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const res = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { identifier, code, newPassword }
      });
      localStorage.setItem('qrs_token', res.token);
      localStorage.setItem('qrs_user', JSON.stringify(res.user));
      setUser(res.user);
      notify('Password updated! You are now logged in.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="qrs-container" style={{ padding: '44px 20px', maxWidth: '500px' }}>
      <div className="qrs-card" style={{ padding: '32px' }}>
        <KeyRound size={26} color="var(--qrs-green)" style={{ marginBottom: '10px' }} />
        <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '6px' }}>
          Recover Your Account PIN / Password
        </h1>
        <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)', marginBottom: '18px' }}>
          Enter your registered mobile number (03XX-XXXXXXX) or email address.
        </p>

        {error && (
          <div
            style={{
              padding: '11px 14px',
              borderRadius: '10px',
              background: 'var(--qrs-danger-soft)',
              color: 'var(--qrs-danger)',
              fontWeight: 600,
              marginBottom: '14px'
            }}
          >
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequestOtp} style={{ display: 'grid', gap: '14px' }}>
            <div>
              <label className="form-label">Mobile Number or Email *</label>
              <input
                className="form-input"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. 03001110004"
              />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? 'Generating Code...' : 'Send 6-Digit Recovery Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} style={{ display: 'grid', gap: '14px' }}>
            {devCode && (
              <div className="direct-settlement-box">
                <CheckCircle2 size={18} color="var(--qrs-green)" />
                <div>
                  <strong>Local Dev Recovery Code:</strong> <code>{devCode}</code> (pre-filled
                  below)
                </div>
              </div>
            )}

            <div>
              <label className="form-label">6-Digit Recovery Code *</label>
              <input
                className="form-input"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit code"
              />
            </div>

            <div>
              <label className="form-label">New Password or PIN (4+ characters) *</label>
              <input
                type="password"
                className="form-input"
                required
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
              />
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? 'Updating...' : 'Save New Password & Log In'}
            </button>
          </form>
        )}

        <p style={{ textAlign: 'center', marginTop: '18px', fontSize: '13.5px' }}>
          <Link to="/login" style={{ color: 'var(--qrs-green)', fontWeight: 700 }}>
            ← Back to Log In
          </Link>
        </p>
      </div>
    </div>
  );
}
