import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Star,
  Heart,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useRealtime } from '../context/RealtimeContext';
import { apiRequest, resolveMediaUrl } from '../api/client';
import ProximityMap from '../components/ProximityMap';
import ServiceCard from '../components/ServiceCard';
import ListenButton from '../components/ListenButton';
import AudioWavePlayer from '../components/AudioWavePlayer';
import ProviderReviewsSection from '../components/ProviderReviewsSection';

export default function UstadProfilePage() {
  const { id } = useParams();
  const { user, toggleSavedItem, viewerLocation, trades, lang, notify } = useApp();
  const { openConversationWith } = useRealtime();

  const [ustad, setUstad] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [portfolioLightbox, setPortfolioLightbox] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({
      lat: String(viewerLocation.lat),
      lng: String(viewerLocation.lng)
    });
    apiRequest(`/api/providers/${id}?${params.toString()}`)
      .then((data) => {
        setUstad(data.provider || data.ustad);
        setServices(data.services || []);
      })
      .catch((err) => setError(err.message || 'Could not load service provider profile'))
      .finally(() => setLoading(false));
  }, [id, viewerLocation.lat, viewerLocation.lng]);

  if (loading) {
    return (
      <div className="qrs-container" style={{ padding: '48px 28px' }}>
        <div className="skeleton" style={{ height: '380px' }} />
      </div>
    );
  }

  if (error || !ustad) {
    return (
      <div className="qrs-container" style={{ padding: '64px 28px', textAlign: 'center' }}>
        <div className="qrs-card" style={{ padding: '44px', maxWidth: '480px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            Profile Not Found
          </h2>
          <p style={{ color: 'var(--ink-tertiary)', marginBottom: '20px' }}>{error}</p>
          <Link to="/explore" className="btn btn-dark">
            Back to service providers
          </Link>
        </div>
      </div>
    );
  }

  const isSaved = (user?.savedLaborers || []).some((sid) => String(sid) === String(ustad._id));
  const tradeMeta = trades.find((t) => t.id === ustad.primaryTrade);
  const cred = ustad.credibility || {};
  const subs = cred.subRatings || {};
  const coords = ustad.location?.coordinates || [67.0924, 24.9207];
  const bioText = lang === 'ur' && ustad.bioUr ? ustad.bioUr : ustad.bio;
  const bookHref = services[0]
    ? `/book/${ustad._id}?service=${services[0]._id}&tier=0`
    : `/book/${ustad._id}`;

  return (
    <div className="qrs-container has-provider-mobile-bar">
      {/* Subtle Architectural Breadcrumb */}
      <div
        style={{
          paddingTop: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          fontSize: '13px',
          color: 'var(--ink-tertiary)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Link to="/explore" style={{ color: 'var(--ink-secondary)' }}>
            Service Providers
          </Link>
          <span>/</span>
          <Link
            to={`/explore?category=${ustad.primaryTrade}`}
            style={{ color: 'var(--ink-secondary)' }}
          >
            {tradeMeta?.nameEn || 'Skilled Trade'}
          </Link>
          <span>/</span>
          <span style={{ color: 'var(--ink-primary)', fontWeight: 500 }}>{ustad.fullName}</span>
        </div>

        <button
          type="button"
          onClick={() => toggleSavedItem('laborer', ustad._id)}
          className="btn btn-secondary btn-sm"
        >
          <Heart
            size={14}
            color={isSaved ? 'var(--accent)' : 'currentColor'}
            fill={isSaved ? 'var(--accent)' : 'none'}
          />
          <span>{isSaved ? 'Saved' : 'Save profile'}</span>
        </button>
      </div>

      {/* Architectural 2-Column Talent Layout */}
      <div className="profile-layout">
        {/* Left Main Editorial Column */}
        <div>
          {/* Identity Header */}
          <div style={{ display: 'flex', gap: '22px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <img
                src={resolveMediaUrl(ustad.avatarUrl)}
                alt={ustad.fullName}
                width="92"
                height="92"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/brand/default-avatar.svg';
                }}
                style={{
                  width: '92px',
                  height: '92px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  background: 'var(--bg-muted)'
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  right: '4px',
                  bottom: '4px',
                  width: '14px',
                  height: '14px',
                  borderRadius: '50%',
                  background: ustad.isAvailableNow ? 'var(--accent)' : '#b5b5ad',
                  border: '2.5px solid #ffffff'
                }}
              />
            </div>

            <div style={{ flex: 1, minWidth: '240px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: '28px', fontWeight: 700, lineHeight: 1.18 }}>
                  {ustad.fullName}
                </h1>
                {ustad.verification?.isIdentityVerified && (
                  <CheckCircle2
                    size={19}
                    color="var(--accent)"
                    title="CNIC & Trade Verified"
                  />
                )}
                {cred.tier && (
                  <span className="tag-quiet" style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                    {cred.tier}
                  </span>
                )}
              </div>

              <p style={{ fontSize: '16px', color: 'var(--ink-secondary)', marginTop: '4px' }}>
                {ustad.profession || tradeMeta?.nameEn}
              </p>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '6px 10px',
                  marginTop: '10px',
                  fontSize: '13.5px',
                  color: 'var(--ink-tertiary)'
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--ink-primary)', fontWeight: 500 }}>
                  <MapPin size={14} color="var(--accent)" />
                  {ustad.area}, {ustad.city}
                </span>
                {typeof ustad.distanceKm === 'number' && (
                  <>
                    <span>·</span>
                    <span>{ustad.distanceKm} km from your location</span>
                  </>
                )}
                <span>·</span>
                <span>{ustad.experienceYears || 5} years experience</span>
                {cred.repeatClients > 0 && (
                  <>
                    <span>·</span>
                    <span>{cred.repeatClients} repeat households</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Airbnb-Style 4-Stat Credibility Ledger */}
          <div className="profile-cred-ledger">
            <div className="profile-cred-cell">
              <div className="profile-cred-num">{cred.score ?? 74}%</div>
              <div className="profile-cred-lbl">Credibility score</div>
            </div>
            <div className="profile-cred-cell">
              <div className="profile-cred-num" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <span>{cred.averageRating ? cred.averageRating.toFixed(1) : 'New'}</span>
                {cred.averageRating > 0 && (
                  <Star size={17} fill="var(--ink-primary)" color="var(--ink-primary)" />
                )}
              </div>
              <div className="profile-cred-lbl">{cred.totalReviews || 0} verified reviews</div>
            </div>
            <div className="profile-cred-cell">
              <div className="profile-cred-num">{cred.completedJobs || 0}</div>
              <div className="profile-cred-lbl">Completed visits</div>
            </div>
            <div className="profile-cred-cell">
              <div className="profile-cred-num">{cred.onTimeRate ?? 100}%</div>
              <div className="profile-cred-lbl">On-time arrival</div>
            </div>
          </div>

          {/* Overview, Audio & Skills */}
          <section className="profile-section" style={{ borderTop: 'none', paddingTop: '8px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
                gap: '12px'
              }}
            >
              <h2 style={{ fontSize: '19px', fontWeight: 700 }}>Overview</h2>
              <ListenButton text={`${ustad.fullName}. ${ustad.profession}. ${bioText}`} />
            </div>

            <p style={{ fontSize: '15.5px', lineHeight: 1.72, color: 'var(--ink-secondary)' }}>
              {bioText}
            </p>

            {ustad.voiceBioUrl && (
              <div style={{ marginTop: '18px', maxWidth: '420px' }}>
                <AudioWavePlayer
                  src={ustad.voiceBioUrl}
                  label="Recorded voice introduction by provider"
                />
              </div>
            )}

            {ustad.skills?.length > 0 && (
              <div style={{ marginTop: '24px' }}>
                <div className="eyebrow" style={{ marginBottom: '10px' }}>
                  Specializations & Tools
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {ustad.skills.map((sk) => (
                    <span key={sk} className="tag-quiet" style={{ padding: '6px 13px', fontSize: '13px' }}>
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 4-Pillar Workmanship Scorecard */}
          {cred.totalReviews > 0 && (
            <section className="profile-section">
              <h2 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '18px' }}>
                Workmanship breakdown
              </h2>
              <div className="grid-2" style={{ gap: '16px 36px' }}>
                {[
                  { label: 'Skill & finish quality', val: subs.skillQuality || cred.averageRating },
                  { label: 'Punctuality & ETA accuracy', val: subs.punctuality || cred.averageRating },
                  { label: 'Professionalism & neatness', val: subs.behavior || cred.averageRating },
                  { label: 'Fair direct pricing', val: subs.fairPricing || cred.averageRating }
                ].map((bar) => (
                  <div
                    key={bar.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '14px'
                    }}
                  >
                    <span style={{ fontSize: '14px', color: 'var(--ink-secondary)', flex: 1 }}>
                      {bar.label}
                    </span>
                    <div
                      style={{
                        width: '110px',
                        height: '4px',
                        borderRadius: '4px',
                        background: 'var(--bg-muted)',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(100, ((bar.val || 0) / 5) * 100)}%`,
                          height: '100%',
                          background: 'var(--ink-primary)',
                          borderRadius: '4px'
                        }}
                      />
                    </div>
                    <strong style={{ fontSize: '13.5px', width: '28px', textAlign: 'right' }}>
                      {(bar.val || 0).toFixed(1)}
                    </strong>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Active Service Packages */}
          {services.length > 0 && (
            <section className="profile-section">
              <h2 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '18px' }}>
                Service packages ({services.length})
              </h2>
              <div className="grid-2">
                {services.map((srv) => (
                  <ServiceCard
                    key={srv._id}
                    service={{ ...srv, laborer: ustad, distanceKm: ustad.distanceKm }}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Verified Work Portfolio Gallery */}
          {ustad.portfolioPhotos?.length > 0 && (
            <section className="profile-section">
              <h2 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '16px' }}>
                Recent work portfolio ({ustad.portfolioPhotos.length})
              </h2>
              <div className="portfolio-grid">
                {ustad.portfolioPhotos.map((ph, idx) => (
                  <div
                    key={idx}
                    className="portfolio-thumb"
                    onClick={() => setPortfolioLightbox(resolveMediaUrl(ph.url))}
                  >
                    <img
                      src={resolveMediaUrl(ph.url)}
                      alt={ph.caption || ustad.fullName}
                      width="320"
                      height="210"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Live 4-Pillar Verified Reviews & 5-Star Histogram */}
          <ProviderReviewsSection
            providerId={ustad._id}
            providerName={ustad.fullName}
          />
        </div>

        {/* Right Sticky Connect & Coverage Sidebar */}
        <aside className="profile-hire-panel">
          <div className="eyebrow" style={{ marginBottom: '6px' }}>
            Doorstep Visit & Inspection
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '12px' }}>
            <span style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '30px', fontWeight: 700 }}>
              PKR {ustad.startingVisitFeePkr || 500}
            </span>
            <span style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
              direct estimate
            </span>
          </div>

          <div className="status-pill-quiet" style={{ marginBottom: '20px' }}>
            <span className={`live-dot ${ustad.isAvailableNow ? '' : 'offline'}`} />
            <span>
              {ustad.isAvailableNow
                ? `Available today · replies in ~${cred.avgResponseMinutes || 8}m`
                : 'Currently on an active job'}
            </span>
          </div>

          <div style={{ display: 'grid', gap: '10px', marginBottom: '18px' }}>
            <Link
              to={bookHref}
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
            >
              <span>Book Service</span>
              <ArrowRight size={16} />
            </Link>

            <button
              type="button"
              onClick={() => {
                if (user && String(user._id) === String(ustad._id)) {
                  notify('This is your own Service Provider profile.');
                  return;
                }
                openConversationWith({ participantId: ustad._id });
              }}
              className="btn btn-secondary btn-lg"
              style={{ width: '100%' }}
            >
              <MessageSquare size={15} />
              <span>Message on Platform</span>
            </button>
          </div>

          <div className="direct-settlement-box" style={{ marginBottom: '20px' }}>
            <ShieldCheck size={17} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>Protected platform contact.</strong>{' '}
              Communicate via QuickRepair chat, voice notes, call & location — zero commission,
              direct settlement after work.
            </div>
          </div>

          <div
            style={{
              fontSize: '12.8px',
              color: 'var(--ink-tertiary)',
              display: 'grid',
              gap: '6px',
              paddingBottom: '18px',
              marginBottom: '18px',
              borderBottom: '1px solid var(--border-hairline)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Working hours</span>
              <strong style={{ color: 'var(--ink-primary)', fontWeight: 500 }}>
                {ustad.workingHours?.start || '08:00'} – {ustad.workingHours?.end || '21:00'}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Travel radius</span>
              <strong style={{ color: 'var(--ink-primary)', fontWeight: 500 }}>
                Up to {ustad.serviceRadiusKm || 12} km
              </strong>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--ink-secondary)', marginBottom: '10px' }}>
              Coverage around {ustad.area}
            </div>
            <ProximityMap
              centerLat={coords[1]}
              centerLng={coords[0]}
              radiusKm={ustad.serviceRadiusKm || 10}
              ustads={[ustad]}
              height="190px"
            />
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Bar (< 768px) */}
      <div className="provider-mobile-bar">
        <div>
          <div style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '17px', fontWeight: 700, color: 'var(--ink-primary)' }}>
            PKR {ustad.startingVisitFeePkr || 500}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--ink-tertiary)' }}>
            Starting visit · Rs. 0 fee
          </div>
        </div>
        <Link to={bookHref} className="btn btn-primary" style={{ padding: '11px 20px' }}>
          <span>Book Service</span>
          <ArrowRight size={15} />
        </Link>
      </div>

      {portfolioLightbox && (
        <div className="modal-backdrop" onClick={() => setPortfolioLightbox('')}>
          <div
            style={{ position: 'relative', maxWidth: '90vw', maxHeight: '88vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPortfolioLightbox('')}
              className="btn btn-dark btn-sm"
              style={{ position: 'absolute', top: '12px', right: '12px' }}
            >
              <X size={16} />
              <span>Close</span>
            </button>
            <img
              src={portfolioLightbox}
              alt="Portfolio work"
              style={{
                maxWidth: '90vw',
                maxHeight: '86vh',
                borderRadius: 'var(--radius-md)',
                objectFit: 'contain'
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
