import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Heart, Zap, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resolveMediaUrl } from '../api/client';

export default function ServiceCard({ service }) {
  const { user, toggleSavedItem, trades, lang, t } = useApp();

  const isSaved = (user?.savedServices || []).some((id) => String(id) === String(service._id));
  const tradeMeta = trades.find((tr) => tr.id === service.category);
  const lab = service.laborer || {};
  const coverImg =
    (service.galleryUrls && service.galleryUrls[0]) ||
    tradeMeta?.image ||
    '/assets/trades/electrical.webp';

  return (
    <article
      className="qrs-card qrs-card-hover"
      style={{
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      <div>
        <div style={{ position: 'relative', height: '176px', background: '#e9efe9' }}>
          <img
            src={resolveMediaUrl(coverImg)}
            alt={service.title}
            width="420"
            height="176"
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div
            style={{
              position: 'absolute',
              top: '10px',
              left: '10px',
              display: 'flex',
              gap: '6px',
              flexWrap: 'wrap'
            }}
          >
            {typeof service.distanceKm === 'number' && (
              <span
                className="badge"
                style={{ background: 'rgba(0,30,0,0.84)', color: '#fff' }}
              >
                <MapPin size={12} color="#4ADE33" />
                {service.distanceKm} km
              </span>
            )}
            {service.emergencySameDay && (
              <span className="badge badge-green" style={{ background: '#ffffff' }}>
                <Zap size={12} /> Same-Day Visit
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleSavedItem('service', service._id)}
            aria-label="Save Service"
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(255,255,255,0.94)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Heart
              size={16}
              color={isSaved ? 'var(--qrs-green)' : '#4b5563'}
              fill={isSaved ? 'var(--qrs-green)' : 'none'}
            />
          </button>
        </div>

        <div style={{ padding: '16px' }}>
          {/* Laborer row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '8px' }}>
            <img
              src={resolveMediaUrl(lab.avatarUrl)}
              alt={lab.fullName || 'Ustad'}
              width="32"
              height="32"
              loading="lazy"
              style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
            />
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: 'var(--qrs-ink)'
                }}
              >
                <span>{lab.fullName}</span>
                {lab.verification?.isIdentityVerified && (
                  <CheckCircle2 size={13} color="var(--qrs-green)" />
                )}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--qrs-muted)' }}>
                {service.area || lab.area}, {service.city || lab.city} •{' '}
                {lab.credibility?.score ?? 74}% Credibility
              </div>
            </div>
          </div>

          <Link
            to={`/services/${service._id}`}
            style={{
              display: 'block',
              fontWeight: 700,
              fontSize: '15.5px',
              color: 'var(--qrs-ink)',
              lineHeight: 1.38,
              marginBottom: '8px'
            }}
          >
            {lang === 'ur' && service.titleUr ? service.titleUr : service.title}
          </Link>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '13px',
              color: 'var(--qrs-muted)'
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontWeight: 700,
                color: 'var(--qrs-ink)'
              }}
            >
              <Star size={14} color="#F59E0B" fill="#F59E0B" />
              {(lab.credibility?.averageRating || service.averageRating || 4.8).toFixed(1)}
            </span>
            <span>({service.reviewsCount || lab.credibility?.totalReviews || 0} reviews)</span>
            <span>• {service.packages?.length || 3} Tiers</span>
          </div>
        </div>
      </div>

      <div
        style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--qrs-border-light)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px'
        }}
      >
        <div>
          <span style={{ fontSize: '11px', color: 'var(--qrs-muted)', display: 'block' }}>
            Direct Starting Visit
          </span>
          <strong style={{ fontSize: '16px', color: 'var(--qrs-ink)' }}>
            PKR {service.startingPricePkr}
          </strong>
        </div>

        <Link to={`/services/${service._id}`} className="btn btn-outline btn-sm">
          {t('viewService')}
        </Link>
      </div>
    </article>
  );
}
