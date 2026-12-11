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
      notify('Recovery code generated.');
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
      notify('Password updated.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="qrs-container" style={{ padding: '56px 20px', maxWidth: '460px' }}>
      <div className="qrs-card" style={{ padding: '36px 32px' }}>
        <KeyRound size={22} color="var(--accent)" style={{ marginBottom: '12px' }} />
        <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '6px' }}>
          Recover account access
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', marginBottom: '20px' }}>
          Enter your registered mobile number (03XX-XXXXXXX) or email address.
        </p>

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

        {step === 1 ? (
          <form onSubmit={handleRequestOtp} style={{ display: 'grid', gap: '16px' }}>
            <div>
              <label className="form-label">Mobile number or email</label>
              <input
                className="form-input"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="03001110004"
              />
            </div>
            <button type="submit" disabled={loading} className="btn btn-dark btn-lg">
              {loading ? 'Sending code...' : 'Send 6-digit code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} style={{ display: 'grid', gap: '16px' }}>
            {devCode && (
              <div className="direct-settlement-box">
                <CheckCircle2 size={17} color="var(--accent)" />
                <div>
                  <strong>Dev recovery code:</strong> <code>{devCode}</code>
                </div>
              </div>
            )}

            <div>
              <label className="form-label">6-digit code</label>
              <input
                className="form-input"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>

            <div>
              <label className="form-label">New password or PIN</label>
              <input
                type="password"
                className="form-input"
                required
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="4+ characters"
              />
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary btn-lg">
              {loading ? 'Saving...' : 'Update password & sign in'}
            </button>
          </form>
        )}

        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '13.5px' }}>
          <Link to="/login" style={{ color: 'var(--ink-secondary)', fontWeight: 500 }}>
            ← Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
