import React from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROUTE_GUIDES } from '../i18n/translations';
import ListenButton from './ListenButton';

function resolveGuideKey(pathname) {
  if (pathname === '/' || pathname === '/home') return 'home';
  if (pathname.startsWith('/explore') || pathname === '/services') return 'explore';
  if (pathname.startsWith('/signup') || pathname.startsWith('/login')) return 'signup';
  if (pathname.startsWith('/leaderboard')) return 'leaderboard';
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/messages')) return 'messages';
  if (pathname.startsWith('/book/')) return 'booking';
  if (pathname.startsWith('/ustad') || pathname.startsWith('/provider') || pathname.startsWith('/services/'))
    return 'profile';
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/bookings') || pathname.startsWith('/settings'))
    return 'dashboard';
  return 'home';
}

export default function SmartGuideBar() {
  const location = useLocation();
  const { guideOpen, toggleGuide, lang } = useApp();

  if (!guideOpen) return null;

  const key = resolveGuideKey(location.pathname);
  const block = ROUTE_GUIDES[key]?.[lang] || ROUTE_GUIDES.home.en;
  const fullSpeechText = `${block.title}. ${block.steps.join(' ')}`;

  return (
    <div className="guide-floating-dock" aria-live="polite">
      <div className="guide-popover-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginBottom: '10px'
          }}
        >
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            {lang === 'ur' ? 'قدم بہ قدم رہنمائی' : 'Quick Step Guide'}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ListenButton text={fullSpeechText} />
            <button
              type="button"
              onClick={toggleGuide}
              className="save-icon-btn"
              aria-label="Close guide"
              style={{ width: '28px', height: '28px' }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div
          style={{
            fontWeight: 600,
            fontSize: '14px',
            color: 'var(--ink-primary)',
            marginBottom: '10px',
            lineHeight: 1.4
          }}
        >
          {block.title}
        </div>

        <div>
          {block.steps.map((step, idx) => (
            <div key={idx} className="guide-step-row">
              <span className="guide-step-num">0{idx + 1}</span>
              <span>{step.replace(/^[0-9١٢٣]+[.۔]\s*/, '')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
