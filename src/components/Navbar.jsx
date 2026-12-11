import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  MapPin,
  Heart,
  HelpCircle,
  Menu,
  X,
  LogOut
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resolveMediaUrl } from '../api/client';

export default function Navbar() {
  const {
    user,
    logout,
    updateProfile,
    lang,
    toggleLang,
    t,
    guideOpen,
    toggleGuide,
    viewerLocation,
    setLocationModalOpen,
    notify
  } = useApp();

  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const savedCount =
    (user?.savedLaborers?.length || 0) + (user?.savedServices?.length || 0);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
    setMobileOpen(false);
  };

  const handleToggleAvailability = async () => {
    try {
      const next = !user.isAvailableNow;
      await updateProfile({ isAvailableNow: next });
      notify(next ? 'Status: Available for local work' : 'Status: Busy');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const isActive = (path) =>
    path === '/explore'
      ? location.pathname.startsWith('/explore') || location.pathname === '/services'
      : location.pathname === path;

  return (
    <header className="qrs-header">
      <div className="qrs-container qrs-header-inner">
        {/* Left: Minimal Wordmark + Text Navigation */}
        <div className="qrs-header-left">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}
          >
            <img
              src="/brand/qrs-logo-light.svg"
              alt="QuickRepair"
              width="156"
              height="32"
              style={{ height: '30px', width: 'auto' }}
            />
          </Link>

          <nav className="qrs-nav-links">
            <Link
              to="/explore"
              className={`qrs-nav-link ${isActive('/explore') ? 'active' : ''}`}
            >
              {t('findUstads')}
            </Link>
            <Link
              to="/how-it-works"
              className={`qrs-nav-link ${isActive('/how-it-works') ? 'active' : ''}`}
            >
              {t('howItWorks')}
            </Link>
            <Link
              to="/help"
              className={`qrs-nav-link ${isActive('/help') ? 'active' : ''}`}
            >
              {t('helpCenter')}
            </Link>
          </nav>
        </div>

        {/* Center-Right Unified Search + Neighborhood Capsule */}
        <form onSubmit={handleSearch} className="header-capsule">
          <Search size={15} color="var(--ink-tertiary)" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'ur' ? 'ہنر تلاش کریں...' : 'Search trades...'}
            aria-label="Search skilled trades"
          />
          <span className="header-capsule-divider" />
          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            className="header-area-trigger"
            title="Change neighborhood"
          >
            <MapPin size={13} color="var(--accent)" style={{ flexShrink: 0 }} />
            <span>{viewerLocation.area}</span>
          </button>
        </form>

        {/* Right: Quiet Actions */}
        <div className="qrs-header-right">
          <button
            type="button"
            onClick={toggleLang}
            className="btn-text"
            title="Switch language"
          >
            {lang === 'en' ? 'اردو' : 'EN'}
          </button>

          <button
            type="button"
            onClick={toggleGuide}
            className="btn-text"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              color: guideOpen ? 'var(--ink-primary)' : 'var(--ink-tertiary)'
            }}
            title="Toggle step-by-step guide"
          >
            <HelpCircle size={15} />
            <span>Guide</span>
          </button>

          {user ? (
            <>
              {user.role === 'laborer' && (
                <button
                  type="button"
                  onClick={handleToggleAvailability}
                  className="btn btn-secondary btn-sm"
                >
                  <span className={`live-dot ${user.isAvailableNow ? '' : 'offline'}`} />
                  <span>{user.isAvailableNow ? 'Available' : 'Busy'}</span>
                </button>
              )}

              <Link to="/saved" className="btn-text" title="Saved favorites" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Heart
                  size={15}
                  color={savedCount > 0 ? 'var(--accent)' : 'currentColor'}
                  fill={savedCount > 0 ? 'var(--accent)' : 'none'}
                />
                {savedCount > 0 && <span>{savedCount}</span>}
              </Link>

              <Link to="/dashboard" className="btn-text" style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                {t('dashboard')}
              </Link>

              <Link
                to="/settings/profile"
                title={user.fullName}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  marginLeft: '4px'
                }}
              >
                <img
                  src={resolveMediaUrl(user.avatarUrl)}
                  alt={user.fullName}
                  width="34"
                  height="34"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/brand/default-avatar.svg';
                  }}
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1px solid var(--border-subtle)'
                  }}
                />
              </Link>

              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="btn-text"
                title={t('logout')}
                aria-label={t('logout')}
              >
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-text" style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                {t('login')}
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                {t('signup')}
              </Link>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="qrs-mobile-trigger">
          <button type="button" onClick={toggleGuide} className="btn-text" aria-label="Toggle guide">
            <HelpCircle size={16} />
          </button>
          <button type="button" onClick={toggleLang} className="btn-text">
            {lang === 'en' ? 'اردو' : 'EN'}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="btn btn-secondary btn-sm"
            aria-label="Open menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Clean Mobile Menu */}
      {mobileOpen && (
        <div
          style={{
            background: '#ffffff',
            borderTop: '1px solid var(--border-hairline)',
            padding: '16px 20px 22px',
            display: 'grid',
            gap: '14px'
          }}
        >
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              className="form-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
            />
            <button type="submit" className="btn btn-dark">
              <Search size={16} />
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setLocationModalOpen(true);
            }}
            className="btn btn-secondary btn-sm"
            style={{ justifyContent: 'flex-start' }}
          >
            <MapPin size={14} color="var(--accent)" />
            <span>
              {viewerLocation.area}, {viewerLocation.city}
            </span>
          </button>

          <div style={{ display: 'grid', gap: '10px', fontWeight: 500, fontSize: '15px' }}>
            <Link to="/explore" onClick={() => setMobileOpen(false)}>
              {t('findUstads')}
            </Link>
            <Link to="/how-it-works" onClick={() => setMobileOpen(false)}>
              {t('howItWorks')}
            </Link>
            <Link to="/help" onClick={() => setMobileOpen(false)}>
              {t('helpCenter')}
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)}>
              {t('about')}
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)}>
              {t('contact')}
            </Link>
          </div>

          {user ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '10px', borderTop: '1px solid var(--border-hairline)' }}>
              <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="btn btn-primary btn-sm">
                {t('dashboard')}
              </Link>
              <Link to="/settings/profile" onClick={() => setMobileOpen(false)} className="btn btn-secondary btn-sm">
                {t('profileSettings')}
              </Link>
              <Link to="/saved" onClick={() => setMobileOpen(false)} className="btn btn-secondary btn-sm">
                {t('saved')} ({savedCount})
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                  navigate('/');
                }}
                className="btn btn-danger btn-sm"
              >
                {t('logout')}
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', paddingTop: '8px' }}>
              <Link to="/login" onClick={() => setMobileOpen(false)} className="btn btn-secondary">
                {t('login')}
              </Link>
              <Link to="/signup" onClick={() => setMobileOpen(false)} className="btn btn-primary">
                {t('signup')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
