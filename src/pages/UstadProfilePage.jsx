import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Star,
  Heart,
  Award,
  PhoneCall,
  Clock,
  ShieldCheck,
  Repeat,
  Volume2,
  CalendarCheck
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, resolveMediaUrl } from '../api/client';
import ProximityMap from '../components/ProximityMap';
import ServiceCard from '../components/ServiceCard';
import ListenButton from '../components/ListenButton';

export default function UstadProfilePage() {
  const { id } = useParams();
  const { user, toggleSavedItem, viewerLocation, trades, lang, notify } = useApp();

  const [ustad, setUstad] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({
      lat: String(viewerLocation.lat),
      lng: String(viewerLocation.lng)
    });
    apiRequest(`/api/ustads/${id}?${params.toString()}`)
      .then((data) => {
        setUstad(data.ustad);
        setServices(data.services || []);
      })
      .catch((err) => setError(err.message || 'Could not load Ustad profile'))
      .finally(() => setLoading(false));
  }, [id, viewerLocation.lat, viewerLocation.lng]);

  if (loading) {
    return (
      <div className="qrs-container" style={{ padding: '32px 20px' }}>
        <div className="skeleton" style={{ height: '340px' }} />
      </div>
    );
  }

  if (error || !ustad) {
    return (
      <div className="qrs-container" style={{ padding: '48px 20px', textAlign: 'center' }}>
        <div className="qrs-card" style={{ padding: '36px', maxWidth: '500px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            Ustad Profile Not Found
          </h2>
          <p style={{ color: 'var(--qrs-muted)', marginBottom: '18px' }}>{error}</p>
          <Link to="/explore" className="btn btn-primary">
            Back to Nearby Ustads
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

  return (
    <div className="qrs-container" style={{ padding: '28px 20px 48px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: '24px',
          alignItems: 'start'
        }}
      >
        {/* Main Profile Column (spans wider via flex/grid on large viewports) */}
        <div style={{ gridColumn: 'span 2', minWidth: 0 }} className="profile-main-col">
          {/* Header Identity Card */}
          <div className="qrs-card" style={{ padding: '26px', marginBottom: '22px' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '16px',
                alignItems: 'flex-start'
              }}
            >
              <div style={{ display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}>
                  <img
                    src={resolveMediaUrl(ustad.avatarUrl)}
                    alt={ustad.fullName}
                    width="84"
                    height="84"
                    style={{
                      width: '84px',
                      height: '84px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '3px solid var(--qrs-green-border)'
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      bottom: '4px',
                      right: '4px',
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      background: ustad.isAvailableNow ? '#14A800' : '#9ca3af',
                      border: '2.5px solid #fff'
                    }}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h1 style={{ fontSize: '25px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                      {ustad.fullName}
                    </h1>
                    {ustad.verification?.isIdentityVerified && (
                      <span className="badge badge-green">
                        <CheckCircle2 size={13} /> CNIC & Trade Verified
                      </span>
                    )}
                    {cred.tier && (
                      <span
                        className={`badge ${
                          cred.tier === 'Top Rated Pro' ? 'badge-gold' : 'badge-green'
                        }`}
                      >
                        <Award size={13} /> {cred.tier}
                      </span>
                    )}
                  </div>

                  <p style={{ fontSize: '15.5px', fontWeight: 600, color: 'var(--qrs-muted)', marginTop: '3px' }}>
                    {ustad.profession || tradeMeta?.nameEn}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '12px',
                      marginTop: '8px',
                      fontSize: '13.5px',
                      color: 'var(--qrs-text)'
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700, color: 'var(--qrs-green-dark)' }}>
                      <MapPin size={15} color="var(--qrs-green)" />
                      {ustad.area}, {ustad.city}
                      {typeof ustad.distanceKm === 'number' && ` (${ustad.distanceKm} km from you)`}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={14} /> {ustad.experienceYears || 5} yrs experience
                    </span>
                    {cred.repeatClients > 0 && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Repeat size={14} /> {cred.repeatClients} repeat households
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleSavedItem('laborer', ustad._id)}
                className={`btn btn-sm ${isSaved ? 'btn-primary' : 'btn-ghost'}`}
              >
                <Heart size={15} fill={isSaved ? '#fff' : 'none'} />
                <span>{isSaved ? 'Saved' : 'Save Ustad'}</span>
              </button>
            </div>

            {/* Bio + Audio Listen + Voice Bio */}
            <div
              style={{
                marginTop: '20px',
                paddingTop: '18px',
                borderTop: '1px solid var(--qrs-border-light)'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                  flexWrap: 'wrap',
                  gap: '8px'
                }}
              >
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--qrs-ink)' }}>
                  About This Craftsman
                </h2>
                <ListenButton text={`${ustad.fullName}. ${ustad.profession}. ${bioText}`} />
              </div>

              <p style={{ fontSize: '14.5px', lineHeight: 1.7, color: 'var(--qrs-text)' }}>
                {bioText}
              </p>

              {ustad.voiceBioUrl && (
                <div
                  style={{
                    marginTop: '14px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: 'var(--qrs-green-tint)',
                    border: '1px solid var(--qrs-green-border)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '10px'
                  }}
                >
                  <Volume2 size={18} color="var(--qrs-green)" />
                  <strong style={{ fontSize: '13.5px' }}>Listen to Ustad’s Recorded Voice Intro:</strong>
                  <audio
                    controls
                    src={resolveMediaUrl(ustad.voiceBioUrl)}
                    style={{ height: '34px', flex: '1 1 240px' }}
                  />
                </div>
              )}

              {/* Skills */}
              {ustad.skills?.length > 0 && (
                <div style={{ marginTop: '16px' }}>
                  <h3 style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--qrs-muted)', marginBottom: '8px' }}>
                    VERIFIED HARD-LABOR SKILLS
                  </h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                    {ustad.skills.map((sk) => (
                      <span key={sk} className="skill-chip">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 4-Pillar Credibility & Reputation Breakdown */}
          <div className="qrs-card" style={{ padding: '26px', marginBottom: '22px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '14px' }}>
              Account Credibility & 4-Pillar Client Ratings
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '12px',
                marginBottom: '18px'
              }}
            >
              <div style={{ padding: '14px', borderRadius: '12px', background: 'var(--qrs-green-tint)' }}>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-green)' }}>
                  {cred.score ?? 74}%
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--qrs-ink)' }}>
                  Credibility Score
                </div>
              </div>
              <div style={{ padding: '14px', borderRadius: '12px', background: 'var(--qrs-bg)' }}>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Star size={20} color="#F59E0B" fill="#F59E0B" />
                  {cred.averageRating ? cred.averageRating.toFixed(1) : 'New'}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--qrs-muted)' }}>
                  {cred.totalReviews || 0} Verified Reviews
                </div>
              </div>
              <div style={{ padding: '14px', borderRadius: '12px', background: 'var(--qrs-bg)' }}>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                  {cred.completedJobs || 0}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--qrs-muted)' }}>
                  Completed Jobs
                </div>
              </div>
              <div style={{ padding: '14px', borderRadius: '12px', background: 'var(--qrs-bg)' }}>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                  {cred.onTimeRate ?? 100}%
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--qrs-muted)' }}>
                  On-Time Arrival
                </div>
              </div>
            </div>

            {/* 4 Pillars */}
            {cred.totalReviews > 0 && (
              <div style={{ display: 'grid', gap: '10px' }}>
                {[
                  { label: 'Skill & Workmanship Quality', val: subs.skillQuality || cred.averageRating },
                  { label: 'Punctuality & ETA Accuracy', val: subs.punctuality || cred.averageRating },
                  { label: 'Behavior & Cleanliness', val: subs.behavior || cred.averageRating },
                  { label: 'Fair & Honest Direct Pricing', val: subs.fairPricing || cred.averageRating }
                ].map((bar) => (
                  <div key={bar.label} style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <span style={{ width: '215px', fontSize: '13.5px', fontWeight: 600 }}>
                      {bar.label}
                    </span>
                    <div
                      style={{
                        flex: 1,
                        minWidth: '140px',
                        height: '9px',
                        borderRadius: '999px',
                        background: '#e5ece5',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(100, ((bar.val || 0) / 5) * 100)}%`,
                          height: '100%',
                          background: 'var(--qrs-green)',
                          borderRadius: '999px'
                        }}
                      />
                    </div>
                    <strong style={{ width: '42px', textAlign: 'right', fontSize: '13.5px' }}>
                      {(bar.val || 0).toFixed(1)}★
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active 3-Tier Services by this Ustad */}
          {services.length > 0 && (
            <div style={{ marginBottom: '22px' }}>
              <h2 style={{ fontSize: '19px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '12px' }}>
                Service Packages Offered by {ustad.fullName}
              </h2>
              <div className="grid-2">
                {services.map((srv) => (
                  <ServiceCard key={srv._id} service={{ ...srv, laborer: ustad, distanceKm: ustad.distanceKm }} />
                ))}
              </div>
            </div>
          )}

          {/* Previous Clients & Work History */}
          {ustad.workHistoryHighlights?.length > 0 && (
            <div className="qrs-card" style={{ padding: '26px', marginBottom: '22px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '14px' }}>
                Previous Clients & Verified Neighborhood Jobs
              </h2>
              <div style={{ display: 'grid', gap: '14px' }}>
                {ustad.workHistoryHighlights.map((wh, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '14px 16px',
                      borderRadius: '12px',
                      background: 'var(--qrs-bg)',
                      border: '1px solid var(--qrs-border-light)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                      <strong style={{ color: 'var(--qrs-ink)' }}>{wh.jobTitle}</strong>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700 }}>
                        <Star size={14} color="#F59E0B" fill="#F59E0B" /> {wh.rating}.0
                      </span>
                    </div>
                    <p style={{ fontSize: '13.8px', margin: '6px 0', color: 'var(--qrs-text)' }}>
                      “{wh.comment}”
                    </p>
                    <div style={{ fontSize: '12px', color: 'var(--qrs-muted)' }}>
                      {wh.clientName} • {wh.area} • {wh.completedDate}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Right Action & Location Sidebar */}
        <aside style={{ display: 'grid', gap: '18px' }}>
          <div className="qrs-card" style={{ padding: '22px' }}>
            <div style={{ fontSize: '12.5px', color: 'var(--qrs-muted)', fontWeight: 600 }}>
              ESTIMATED DOORSTEP VISIT / DIAGNOSIS
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--qrs-ink)', margin: '4px 0 12px' }}>
              PKR {ustad.startingVisitFeePkr || 500}
            </div>

            <div className="direct-settlement-box" style={{ marginBottom: '16px' }}>
              <ShieldCheck size={18} color="var(--qrs-green)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Rs. 0 Online Payment:</strong> Connect & book for free. Settle labor
                directly with {ustad.fullName.split(' ')[0]} on-site after work.
              </div>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              {services[0] ? (
                <Link to={`/services/${services[0]._id}`} className="btn btn-primary" style={{ width: '100%' }}>
                  <CalendarCheck size={17} />
                  <span>View 3-Tier Rates & Book Visit</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    notify('Direct Ustad contact ready below — call mobile number to confirm visit!')
                  }
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  <CalendarCheck size={17} />
                  <span>Request Direct Visit</span>
                </button>
              )}

              <a
                href={`tel:${ustad.phoneNumber}`}
                className="btn btn-outline"
                style={{ width: '100%' }}
              >
                <PhoneCall size={16} />
                <span>Call Ustad ({ustad.phoneNumber})</span>
              </a>
            </div>

            <div
              style={{
                marginTop: '14px',
                fontSize: '12.5px',
                color: 'var(--qrs-muted)',
                display: 'grid',
                gap: '5px'
              }}
            >
              <div>
                • Status:{' '}
                <strong style={{ color: ustad.isAvailableNow ? 'var(--qrs-green)' : 'inherit' }}>
                  {ustad.isAvailableNow ? 'Available Today' : 'Currently on a Job'}
                </strong>
              </div>
              <div>
                • Working Hours: {ustad.workingHours?.start || '08:00'} –{' '}
                {ustad.workingHours?.end || '21:00'}
              </div>
              <div>• Service Radius: Up to {ustad.serviceRadiusKm || 12} km around {ustad.area}</div>
            </div>
          </div>

          {/* Service Area Map */}
          <div className="qrs-card" style={{ padding: '16px' }}>
            <h3 style={{ fontSize: '14.5px', fontWeight: 700, marginBottom: '10px' }}>
              Service Coverage Around {ustad.area}
            </h3>
            <ProximityMap
              centerLat={coords[1]}
              centerLng={coords[0]}
              radiusKm={ustad.serviceRadiusKm || 10}
              ustads={[ustad]}
              height="220px"
            />
          </div>
        </aside>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .profile-main-col {
            grid-column: span 1 !important;
          }
        }
      `}</style>
    </div>
  );
}
