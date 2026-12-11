import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  MapPin,
  Heart,
  HelpCircle,
  Bell,
  MessageSquare,
  Menu,
  X,
  LogOut
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useRealtime } from '../context/RealtimeContext';
import { resolveMediaUrl } from '../api/client';

function formatNotifTime(iso) {
  if (!iso) return '';
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.round(diffMin / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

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

  const {
    unreadMessagesCount,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead
  } = useRealtime();

  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifWrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (ev) => {
      if (notifWrapRef.current && !notifWrapRef.current.contains(ev.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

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

  const handleNotificationClick = async (notif) => {
    setNotifOpen(false);
    if (!notif.isRead) {
      await markNotificationRead(notif._id);
    }
    if (notif.linkUrl) {
      navigate(notif.linkUrl);
    }
  };

  const isActive = (path) => {
    if (path === '/explore') {
      return location.pathname.startsWith('/explore') || location.pathname === '/services';
    }
    if (path === '/messages') {
      return location.pathname.startsWith('/messages');
    }
    if (path === '/leaderboard') {
      return location.pathname.startsWith('/leaderboard');
    }
    if (path === '/admin') {
      return location.pathname.startsWith('/admin');
    }
    return location.pathname === path;
  };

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
              to="/leaderboard"
              className={`qrs-nav-link ${isActive('/leaderboard') ? 'active' : ''}`}
            >
              {t('topProviders')}
            </Link>
            <Link
              to="/how-it-works"
              className={`qrs-nav-link qrs-nav-link-secondary ${
                isActive('/how-it-works') ? 'active' : ''
              }`}
            >
              {t('howItWorks')}
            </Link>
          </nav>
        </div>

        {/* Center Unified Search + Neighborhood Capsule */}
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

        {/* Right: Quiet Actions, Unread Messages & Notification Bell */}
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

              <Link
                to="/messages"
                className="btn-text"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: isActive('/messages') ? 700 : 600,
                  color: 'var(--ink-primary)'
                }}
              >
                <MessageSquare size={15} />
                <span>{t('messages')}</span>
                {unreadMessagesCount > 0 && (
                  <span className="nav-unread-badge">{unreadMessagesCount}</span>
                )}
              </Link>

              {/* Notification Bell Popover */}
              <div className="notif-popover-wrap" ref={notifWrapRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="btn-text"
                  aria-label="Open notifications"
                  title="Notifications"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    position: 'relative'
                  }}
                >
                  <Bell size={16} />
                  {unreadNotificationsCount > 0 && (
                    <span className="nav-unread-badge">{unreadNotificationsCount}</span>
                  )}
                </button>

                {notifOpen && (
                  <div className="notif-popover-panel" role="dialog" aria-label="Notifications">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '13px 16px',
                        borderBottom: '1px solid var(--border-hairline)'
                      }}
                    >
                      <strong style={{ fontSize: '14px', fontWeight: 700 }}>
                        Notifications
                      </strong>
                      {unreadNotificationsCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: 'var(--accent)'
                          }}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    {notifications.length === 0 ? (
                      <div style={{ padding: '28px 18px', textAlign: 'center', fontSize: '13px', color: 'var(--ink-tertiary)' }}>
                        No notifications yet.
                      </div>
                    ) : (
                      <div>
                        {notifications.slice(0, 12).map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => handleNotificationClick(n)}
                            className={`notif-item-btn ${n.isRead ? '' : 'unread'}`}
                          >
                            <img
                              src={resolveMediaUrl(n.actor?.avatarUrl)}
                              alt={n.actor?.fullName || 'QuickRepair'}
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
                                flexShrink: 0,
                                marginTop: '2px'
                              }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                                <span
                                  style={{
                                    fontSize: '13px',
                                    fontWeight: n.isRead ? 500 : 700,
                                    color: 'var(--ink-primary)',
                                    lineHeight: 1.35
                                  }}
                                >
                                  {n.title}
                                </span>
                                {!n.isRead && (
                                  <span
                                    className="live-dot"
                                    style={{ width: '7px', height: '7px', marginTop: '4px' }}
                                  />
                                )}
                              </div>
                              {n.body && (
                                <div
                                  style={{
                                    fontSize: '12px',
                                    color: 'var(--ink-tertiary)',
                                    marginTop: '2px',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  {n.body}
                                </div>
                              )}
                              <div style={{ fontSize: '11px', color: 'var(--ink-faint)', marginTop: '3px' }}>
                                {formatNotifTime(n.createdAt)}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Link
                to="/saved"
                className="btn-text"
                title="Saved favorites"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <Heart
                  size={15}
                  color={savedCount > 0 ? 'var(--accent)' : 'currentColor'}
                  fill={savedCount > 0 ? 'var(--accent)' : 'none'}
                />
                {savedCount > 0 && <span>{savedCount}</span>}
              </Link>

              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="btn-text"
                  style={{
                    fontWeight: 700,
                    color: isActive('/admin') ? 'var(--accent)' : 'var(--ink-primary)'
                  }}
                >
                  {t('adminCenter')}
                </Link>
              )}

              <Link
                to="/dashboard"
                className="btn-text"
                style={{ fontWeight: 600, color: 'var(--ink-primary)' }}
              >
                {t('dashboard')}
              </Link>

              <Link
                to="/settings/profile"
                title={user.fullName}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  marginLeft: '2px'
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
              <Link
                to="/login"
                className="btn-text"
                style={{ fontWeight: 600, color: 'var(--ink-primary)' }}
              >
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
          {user && (
            <Link
              to="/messages"
              className="btn-text"
              aria-label="Messages"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <MessageSquare size={16} />
              {unreadMessagesCount > 0 && (
                <span className="nav-unread-badge">{unreadMessagesCount}</span>
              )}
            </Link>
          )}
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
            <Link to="/leaderboard" onClick={() => setMobileOpen(false)}>
              {t('topProviders')}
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
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                paddingTop: '10px',
                borderTop: '1px solid var(--border-hairline)'
              }}
            >
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="btn btn-dark btn-sm"
                >
                  {t('adminCenter')}
                </Link>
              )}
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="btn btn-primary btn-sm"
              >
                {t('dashboard')}
              </Link>
              <Link
                to="/messages"
                onClick={() => setMobileOpen(false)}
                className="btn btn-secondary btn-sm"
              >
                <span>{t('messages')}</span>
                {unreadMessagesCount > 0 && (
                  <span className="nav-unread-badge">{unreadMessagesCount}</span>
                )}
              </Link>
              <Link
                to="/settings/profile"
                onClick={() => setMobileOpen(false)}
                className="btn btn-secondary btn-sm"
              >
                {t('profileSettings')}
              </Link>
              <Link
                to="/saved"
                onClick={() => setMobileOpen(false)}
                className="btn btn-secondary btn-sm"
              >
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
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '10px',
                paddingTop: '8px'
              }}
            >
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="btn btn-secondary"
              >
                {t('login')}
              </Link>
              <Link
                to="/signup"
                onClick={() => setMobileOpen(false)}
                className="btn btn-primary"
              >
                {t('signup')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
