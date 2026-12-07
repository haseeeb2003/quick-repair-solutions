import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  MapPin,
  Heart,
  Lightbulb,
  Menu,
  X,
  User,
  LayoutDashboard,
  LogOut,
  Languages,
  CheckCircle2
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
      notify(
        next
          ? 'Status set to Available Now! You are boosted in nearby searches.'
          : 'Status set to Busy.'
      );
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        background: '#ffffff',
        borderBottom: '1px solid var(--qrs-border-light)'
      }}
    >
      <div
        className="qrs-container"
        style={{
          minHeight: '68px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          paddingTop: '8px',
          paddingBottom: '8px'
        }}
      >
        {/* Left: Brand Logo + Primary Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', minWidth: 0 }}>
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}
          >
            <img
              src="/brand/qrs-logo-light.svg"
              alt="Quick Repair Solutions"
              width="196"
              height="40"
              style={{ height: '38px', width: 'auto' }}
            />
          </Link>

          <nav
            className="desktop-nav"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              fontSize: '13.8px',
              fontWeight: 600,
              whiteSpace: 'nowrap'
            }}
          >
            <Link
              to="/explore"
              style={{
                color: isActive('/explore') ? 'var(--qrs-green)' : 'var(--qrs-ink)'
              }}
            >
              {t('findUstads')}
            </Link>
            <Link
              to="/how-it-works"
              style={{
                color: isActive('/how-it-works') ? 'var(--qrs-green)' : 'var(--qrs-ink)'
              }}
            >
              {t('howItWorks')}
            </Link>
            <Link
              to="/help"
              style={{
                color: isActive('/help') ? 'var(--qrs-green)' : 'var(--qrs-ink)'
              }}
            >
              {t('helpCenter')}
            </Link>
          </nav>
        </div>

        {/* Center: Quick Search + Area Proximity Pill */}
        <div
          className="desktop-search"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flex: '1 1 320px',
            maxWidth: '460px'
          }}
        >
          <form
            onSubmit={handleSearch}
            style={{
              display: 'flex',
              alignItems: 'center',
              flex: 1,
              background: 'var(--qrs-bg)',
              border: '1.5px solid var(--qrs-border)',
              borderRadius: '999px',
              padding: '3px 6px 3px 14px'
            }}
          >
            <Search size={16} color="var(--qrs-muted)" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label="Search skilled trades"
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                padding: '6px 8px',
                width: '100%',
                fontSize: '13.5px',
                color: 'var(--qrs-ink)'
              }}
            />
          </form>

          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            className="btn btn-ghost btn-sm"
            title="Change your area for proximity search"
            style={{ flexShrink: 0 }}
          >
            <MapPin size={14} color="var(--qrs-green)" />
            <span
              style={{
                maxWidth: '125px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {viewerLocation.area}
            </span>
          </button>
        </div>

        {/* Right: Accessibility Toggles + Auth / User Controls */}
        <div
          className="desktop-actions"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}
        >
          <button
            type="button"
            onClick={toggleLang}
            className="btn btn-ghost btn-sm"
            title="Switch English / Urdu"
          >
            <Languages size={15} color="var(--qrs-green)" />
            <span>{lang === 'en' ? 'اردو' : 'English'}</span>
          </button>

          <button
            type="button"
            onClick={toggleGuide}
            className={`btn btn-sm ${guideOpen ? 'btn-outline' : 'btn-ghost'}`}
            title="Toggle page guide suggestions"
          >
            <Lightbulb size={15} />
          </button>

          {user ? (
            <>
              {user.role === 'laborer' && (
                <button
                  type="button"
                  onClick={handleToggleAvailability}
                  className={`btn btn-sm ${
                    user.isAvailableNow ? 'btn-primary' : 'btn-ghost'
                  }`}
                >
                  <CheckCircle2 size={14} />
                  <span>{user.isAvailableNow ? 'Available' : 'Busy'}</span>
                </button>
              )}

              <Link
                to="/saved"
                className="btn btn-ghost btn-sm"
                title="Saved Ustads & Services"
              >
                <Heart
                  size={15}
                  color={savedCount > 0 ? 'var(--qrs-green)' : 'currentColor'}
                  fill={savedCount > 0 ? 'var(--qrs-green)' : 'none'}
                />
                {savedCount > 0 && <span>{savedCount}</span>}
              </Link>

              <Link to="/dashboard" className="btn btn-outline btn-sm">
                <LayoutDashboard size={15} />
                <span>{t('dashboard')}</span>
              </Link>

              <Link
                to="/settings/profile"
                title={user.fullName}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '3px 8px 3px 4px',
                  borderRadius: '999px',
                  border: '1px solid var(--qrs-border)'
                }}
              >
                <img
                  src={resolveMediaUrl(user.avatarUrl)}
                  alt={user.fullName}
                  width="30"
                  height="30"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/brand/default-avatar.svg';
                  }}
                  style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    maxWidth: '90px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {user.fullName.split(' ')[0]}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="btn btn-ghost btn-sm"
                title={t('logout')}
                aria-label={t('logout')}
              >
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                {t('login')}
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                {t('signup')}
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <div className="mobile-nav-trigger" style={{ display: 'none', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={toggleLang}
            className="btn btn-ghost btn-sm"
          >
            {lang === 'en' ? 'اردو' : 'EN'}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="btn btn-ghost btn-sm"
            aria-label="Open navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          style={{
            background: '#ffffff',
            borderTop: '1px solid var(--qrs-border-light)',
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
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
            <button type="submit" className="btn btn-primary">
              <Search size={17} />
            </button>
          </form>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setLocationModalOpen(true);
              }}
              className="btn btn-ghost btn-sm"
            >
              <MapPin size={15} color="var(--qrs-green)" />
              <span>
                {viewerLocation.area}, {viewerLocation.city}
              </span>
            </button>
            <button type="button" onClick={toggleGuide} className="btn btn-outline btn-sm">
              <Lightbulb size={15} />
              <span>{t('guideMode')}</span>
            </button>
          </div>

          <div style={{ display: 'grid', gap: '8px', fontWeight: 600 }}>
            <Link to="/explore" onClick={() => setMobileOpen(false)} style={{ padding: '8px 0' }}>
              {t('findUstads')}
            </Link>
            <Link to="/how-it-works" onClick={() => setMobileOpen(false)} style={{ padding: '8px 0' }}>
              {t('howItWorks')}
            </Link>
            <Link to="/help" onClick={() => setMobileOpen(false)} style={{ padding: '8px 0' }}>
              {t('helpCenter')}
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} style={{ padding: '8px 0' }}>
              {t('about')}
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} style={{ padding: '8px 0' }}>
              {t('contact')}
            </Link>
          </div>

          {user ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--qrs-border-light)' }}>
              <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="btn btn-primary btn-sm">
                <LayoutDashboard size={15} /> {t('dashboard')}
              </Link>
              <Link to="/settings/profile" onClick={() => setMobileOpen(false)} className="btn btn-ghost btn-sm">
                <User size={15} /> {t('profileSettings')}
              </Link>
              <Link to="/saved" onClick={() => setMobileOpen(false)} className="btn btn-ghost btn-sm">
                <Heart size={15} /> {t('saved')} ({savedCount})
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
                <LogOut size={15} /> {t('logout')}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '10px', paddingTop: '8px' }}>
              <Link to="/login" onClick={() => setMobileOpen(false)} className="btn btn-ghost" style={{ flex: 1 }}>
                {t('login')}
              </Link>
              <Link to="/signup" onClick={() => setMobileOpen(false)} className="btn btn-primary" style={{ flex: 1 }}>
                {t('signup')}
              </Link>
            </div>
          )}
        </div>
      )}

      <style>{`
        @media (max-width: 1060px) {
          .desktop-nav, .desktop-search, .desktop-actions {
            display: none !important;
          }
          .mobile-nav-trigger {
            display: flex !important;
          }
        }
      `}</style>
    </header>
  );
}
