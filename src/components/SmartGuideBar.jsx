import React from 'react';
import { useLocation } from 'react-router-dom';
import { Lightbulb, X, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROUTE_GUIDES } from '../i18n/translations';
import ListenButton from './ListenButton';

function resolveGuideKey(pathname) {
  if (pathname === '/' || pathname === '/home') return 'home';
  if (pathname.startsWith('/explore') || pathname === '/services') return 'explore';
  if (pathname.startsWith('/signup') || pathname.startsWith('/login')) return 'signup';
  if (pathname.startsWith('/ustad') || pathname.startsWith('/provider') || pathname.startsWith('/services/'))
    return 'profile';
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/settings')) return 'dashboard';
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
    <div
      style={{
        background: 'var(--qrs-green-soft)',
        borderBottom: '1px solid var(--qrs-green-border)',
        padding: '10px 0'
      }}
    >
      <div
        className="qrs-container"
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '14px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ flex: '1 1 520px', minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 700,
              color: 'var(--qrs-ink)',
              fontSize: '13.5px',
              marginBottom: '4px',
              flexWrap: 'wrap'
            }}
          >
            <Lightbulb size={16} color="var(--qrs-green)" />
            <span>{block.title}</span>
            <span className="badge badge-green" style={{ fontSize: '11px' }}>
              <CheckCircle2 size={11} /> Rs. 0 Platform Fee
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '6px 18px',
              fontSize: '12.8px',
              color: 'var(--qrs-text)'
            }}
          >
            {block.steps.map((step, idx) => (
              <span key={idx}>{step}</span>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ListenButton text={fullSpeechText} />
          <button
            type="button"
            onClick={toggleGuide}
            className="btn btn-ghost btn-sm"
            aria-label="Hide guide tips"
            style={{ padding: '5px 10px', minHeight: '32px' }}
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
