import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Heart, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resolveMediaUrl } from '../api/client';

export default function ServiceCard({ service }) {
  const { user, toggleSavedItem, trades, lang } = useApp();

  const isSaved = (user?.savedServices || []).some((id) => String(id) === String(service._id));
  const tradeMeta = trades.find((tr) => tr.id === service.category);
  const lab = service.laborer || {};
  const coverImg =
    (service.galleryUrls && service.galleryUrls[0]) ||
    tradeMeta?.image ||
    '/assets/trades/electrical.webp';

  return (
    <article
      className="qrs-card"
      style={{
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'border-color 0.18s ease, box-shadow 0.18s ease'
      }}
    >
      <div>
        <Link to={`/services/${service._id}`} style={{ display: 'block', position: 'relative', aspectRatio: '16 / 10', background: 'var(--bg-stone)', overflow: 'hidden' }}>
          <img
            src={resolveMediaUrl(coverImg)}
            alt={service.title}
            width="420"
            height="240"
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleSavedItem('service', service._id);
            }}
            aria-label="Save service"
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.92)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isSaved ? 'var(--accent)' : 'var(--ink-secondary)'
            }}
          >
            <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </Link>

        <div style={{ padding: '18px 20px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <img
                src={resolveMediaUrl(lab.avatarUrl)}
                alt={lab.fullName || 'Service Provider'}
                width="26"
                height="26"
                loading="lazy"
                style={{ width: '26px', height: '26px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
              />
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {lab.fullName}
              </span>
              {lab.verification?.isIdentityVerified && (
                <CheckCircle2 size={13} color="var(--accent)" style={{ flexShrink: 0 }} />
              )}
            </div>

            {typeof service.distanceKm === 'number' && (
              <span style={{ fontSize: '12px', color: 'var(--ink-tertiary)', whiteSpace: 'nowrap' }}>
                {service.distanceKm} km
              </span>
            )}
          </div>

          <Link
            to={`/services/${service._id}`}
            style={{
              display: 'block',
              fontWeight: 600,
              fontSize: '15.5px',
              color: 'var(--ink-primary)',
              lineHeight: 1.4,
              marginBottom: '10px'
            }}
          >
            {lang === 'ur' && service.titleUr ? service.titleUr : service.title}
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--ink-tertiary)' }}>
            <Star size={13} fill="var(--ink-primary)" color="var(--ink-primary)" />
            <strong style={{ color: 'var(--ink-primary)' }}>
              {(lab.credibility?.averageRating || service.averageRating || 4.8).toFixed(1)}
            </strong>
            <span>({service.reviewsCount || lab.credibility?.totalReviews || 0})</span>
            <span>·</span>
            <span>{service.packages?.length || 3} scope tiers</span>
          </div>
        </div>
      </div>

      <div
        style={{
          padding: '13px 20px',
          borderTop: '1px solid var(--border-hairline)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div>
          <span style={{ fontSize: '12px', color: 'var(--ink-tertiary)' }}>From </span>
          <strong style={{ fontSize: '15.5px', color: 'var(--ink-primary)' }}>
            PKR {service.startingPricePkr}
          </strong>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {lab._id && (
            <Link
              to={`/book/${lab._id}?service=${service._id}&tier=0`}
              className="btn-text"
              style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent)' }}
            >
              Book
            </Link>
          )}
          <Link to={`/services/${service._id}`} className="btn-text" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600, color: 'var(--ink-primary)' }}>
            <span>Details</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
