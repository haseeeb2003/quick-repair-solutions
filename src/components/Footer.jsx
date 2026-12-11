import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { trades } = useApp();

  return (
    <footer
      style={{
        background: '#141413',
        color: '#d6d6d0',
        marginTop: '80px',
        padding: '64px 0 32px'
      }}
    >
      <div className="qrs-container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.4fr repeat(3, minmax(160px, 1fr))',
            gap: '40px',
            paddingBottom: '44px',
            borderBottom: '1px solid rgba(255,255,255,0.1)'
          }}
          className="footer-grid"
        >
          <div>
            <Link to="/" style={{ display: 'inline-block', marginBottom: '16px' }}>
              <img
                src="/brand/qrs-logo-dark.svg"
                alt="QuickRepair"
                width="164"
                height="32"
                style={{ height: '30px', width: 'auto' }}
              />
            </Link>
            <p style={{ fontSize: '13.8px', color: '#9c9c94', lineHeight: 1.65, maxWidth: '320px' }}>
              A direct neighborhood management platform connecting homeowners across Pakistan with verified
              local service providers. Ranked by proximity and verified workmanship — zero platform fees.
            </p>
          </div>

          <div>
            <div style={{ color: '#ffffff', fontSize: '12px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '16px' }}>
              Skilled Trades
            </div>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '10px', fontSize: '13.5px' }}>
              {(trades.length > 0
                ? trades.slice(0, 6)
                : [
                    { id: 'electrical', nameEn: 'Electrical Work' },
                    { id: 'plumbing', nameEn: 'Plumbing & Sanitary' },
                    { id: 'ac_hvac', nameEn: 'AC, Fridge & HVAC' },
                    { id: 'carpentry', nameEn: 'Carpentry & Woodwork' },
                    { id: 'masonry', nameEn: 'Masonry & Tile' },
                    { id: 'welding', nameEn: 'Welding & Iron' }
                  ]
              ).map((tr) => (
                <li key={tr.id}>
                  <Link to={`/explore?category=${tr.id}`} style={{ color: '#a8a8a0' }}>
                    {tr.nameEn}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div style={{ color: '#ffffff', fontSize: '12px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '16px' }}>
              Platform
            </div>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '10px', fontSize: '13.5px' }}>
              <li><Link to="/explore" style={{ color: '#a8a8a0' }}>Service Providers</Link></li>
              <li><Link to="/leaderboard" style={{ color: '#a8a8a0' }}>Top Providers Leaderboard</Link></li>
              <li><Link to="/signup?role=laborer" style={{ color: '#a8a8a0' }}>Join as Provider</Link></li>
              <li><Link to="/how-it-works" style={{ color: '#a8a8a0' }}>How It Works</Link></li>
              <li><Link to="/about" style={{ color: '#a8a8a0' }}>About & Mission</Link></li>
              <li><Link to="/trust-safety" style={{ color: '#a8a8a0' }}>Trust & Safety</Link></li>
            </ul>
          </div>

          <div>
            <div style={{ color: '#ffffff', fontSize: '12px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '16px' }}>
              Support
            </div>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '10px', fontSize: '13.5px' }}>
              <li><Link to="/help" style={{ color: '#a8a8a0' }}>Audio Help Center</Link></li>
              <li><Link to="/contact" style={{ color: '#a8a8a0' }}>Contact Support</Link></li>
              <li><Link to="/terms" style={{ color: '#a8a8a0' }}>Terms of Service</Link></li>
              <li><Link to="/privacy" style={{ color: '#a8a8a0' }}>Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        <div
          style={{
            paddingTop: '24px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '12px',
            fontSize: '12.5px',
            color: '#7c7c75'
          }}
        >
          <span>&copy; {new Date().getFullYear()} QuickRepair. All rights reserved.</span>
          <span>Karachi · Lahore · Islamabad · Rawalpindi · Hyderabad · Faisalabad</span>
        </div>
      </div>

      <style>{`
        @media (max-width: 820px) {
          .footer-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
        @media (max-width: 520px) {
          .footer-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </footer>
  );
}
