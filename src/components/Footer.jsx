import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, PhoneCall, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { trades } = useApp();

  return (
    <footer
      style={{
        background: '#001E00',
        color: '#e5efe5',
        marginTop: '64px',
        padding: '52px 0 28px'
      }}
    >
      <div className="qrs-container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '32px',
            paddingBottom: '36px',
            borderBottom: '1px solid rgba(255,255,255,0.14)'
          }}
        >
          {/* Brand Column */}
          <div>
            <Link to="/" style={{ display: 'inline-block', marginBottom: '14px' }}>
              <img
                src="/brand/qrs-logo-dark.svg"
                alt="Quick Repair Solutions"
                width="210"
                height="42"
                style={{ height: '40px', width: 'auto' }}
              />
            </Link>
            <p style={{ fontSize: '13.5px', color: '#b7cbb4', lineHeight: 1.6 }}>
              Bridging hardworking local skilled craftsmen with households across Pakistan.
              Proximity-ranked, credibility-verified, and 100% free with zero platform commission.
            </p>
            <div
              style={{
                marginTop: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '6px 12px',
                borderRadius: '999px',
                background: 'rgba(20, 168, 0, 0.2)',
                border: '1px solid rgba(74, 222, 51, 0.35)',
                color: '#9ef58e',
                fontSize: '12px',
                fontWeight: 600
              }}
            >
              <ShieldCheck size={15} />
              <span>Rs. 0 Commission • Direct Settlement</span>
            </div>
          </div>

          {/* Hard-Labor Trades */}
          <div>
            <h4 style={{ color: '#ffffff', fontSize: '14.5px', fontWeight: 700, marginBottom: '14px' }}>
              Skilled Hard-Labor Trades
            </h4>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '8px', fontSize: '13.5px' }}>
              {(trades.length > 0
                ? trades.slice(0, 6)
                : [
                    { id: 'electrical', nameEn: 'Electrical Work' },
                    { id: 'plumbing', nameEn: 'Plumbing & Sanitary' },
                    { id: 'ac_hvac', nameEn: 'AC, Fridge & HVAC Repair' },
                    { id: 'carpentry', nameEn: 'Carpentry & Woodwork' },
                    { id: 'masonry', nameEn: 'Masonry, Tile & Civil' },
                    { id: 'welding', nameEn: 'Welding, Iron & Aluminum' }
                  ]
              ).map((tr) => (
                <li key={tr.id}>
                  <Link
                    to={`/explore?category=${tr.id}`}
                    style={{ color: '#c4d7c1' }}
                  >
                    {tr.nameEn}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* For Homeowners & Ustads */}
          <div>
            <h4 style={{ color: '#ffffff', fontSize: '14.5px', fontWeight: 700, marginBottom: '14px' }}>
              Platform & Community
            </h4>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '8px', fontSize: '13.5px' }}>
              <li>
                <Link to="/explore" style={{ color: '#c4d7c1' }}>
                  Explore Nearby Ustads
                </Link>
              </li>
              <li>
                <Link to="/signup?role=laborer" style={{ color: '#c4d7c1' }}>
                  Register as Skilled Ustad (Free)
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" style={{ color: '#c4d7c1' }}>
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/about" style={{ color: '#c4d7c1' }}>
                  Our Mission & Story
                </Link>
              </li>
              <li>
                <Link to="/trust-safety" style={{ color: '#c4d7c1' }}>
                  Credibility, Trust & Safety
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Legal */}
          <div>
            <h4 style={{ color: '#ffffff', fontSize: '14.5px', fontWeight: 700, marginBottom: '14px' }}>
              Help & Support
            </h4>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '8px', fontSize: '13.5px' }}>
              <li>
                <Link to="/help" style={{ color: '#c4d7c1' }}>
                  Guided Help Center & Voice FAQs
                </Link>
              </li>
              <li>
                <Link to="/contact" style={{ color: '#c4d7c1' }}>
                  Contact Support Desk
                </Link>
              </li>
              <li>
                <Link to="/terms" style={{ color: '#c4d7c1' }}>
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/privacy" style={{ color: '#c4d7c1' }}>
                  Privacy Policy
                </Link>
              </li>
              <li
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: '#9ef58e',
                  marginTop: '6px'
                }}
              >
                <MapPin size={14} />
                <span>Karachi • Lahore • Islamabad • Hyderabad • Faisalabad</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#c4d7c1' }}>
                <PhoneCall size={14} />
                <span>Helpline: 0800-QRS-HELP</span>
              </li>
            </ul>
          </div>
        </div>

        <div
          style={{
            paddingTop: '20px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '10px',
            fontSize: '12.5px',
            color: '#96ad93'
          }}
        >
          <span>
            &copy; {new Date().getFullYear()} Quick Repair Solutions (QRS). Empowering Skilled Hands.
          </span>
          <span>Hard-Labor Marketplace • Direct On-Site Settlement • Zero Hidden Fees</span>
        </div>
      </div>
    </footer>
  );
}
