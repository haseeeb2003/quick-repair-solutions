import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Star, Heart, ArrowUpRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resolveMediaUrl } from '../api/client';
import AudioWavePlayer from './AudioWavePlayer';

export default function UstadCard({ ustad }) {
  const { user, toggleSavedItem, lang, t } = useApp();

  const isSaved = (user?.savedLaborers || []).some((id) => String(id) === String(ustad._id));
  const cred = ustad.credibility || {};
  const score = cred.score ?? 74;
  const rating = cred.averageRating ? cred.averageRating.toFixed(1) : 'New';

  return (
    <article className="ustad-card">
      <div>
        <div className="ustad-card-head">
          <Link to={`/provider/${ustad._id}`} className="ustad-avatar-wrap">
            <img
              src={resolveMediaUrl(ustad.avatarUrl)}
              alt={ustad.fullName}
              width="56"
              height="56"
              loading="lazy"
              className="ustad-avatar"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/brand/default-avatar.svg';
              }}
            />
            <span
              className={`ustad-online-ring ${ustad.isAvailableNow ? '' : 'offline'}`}
              title={ustad.isAvailableNow ? 'Available now' : 'Currently busy'}
            />
          </Link>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Link to={`/provider/${ustad._id}`} className="ustad-name-link">
                {ustad.fullName}
              </Link>
              {ustad.verification?.isIdentityVerified && (
                <CheckCircle2
                  size={15}
                  color="var(--accent)"
                  style={{ flexShrink: 0 }}
                  title="CNIC & Trade Verified"
                />
              )}
            </div>
            <p className="ustad-headline">
              {ustad.profession}
            </p>
          </div>

          <button
            type="button"
            onClick={() => toggleSavedItem('laborer', ustad._id)}
            aria-label="Save craftsman"
            className={`save-icon-btn ${isSaved ? 'saved' : ''}`}
          >
            <Heart size={17} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Clean Single-Line Architectural Metrics */}
        <div className="ustad-metrics-inline">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600, color: 'var(--ink-primary)' }}>
            <Star size={13} fill="var(--ink-primary)" color="var(--ink-primary)" />
            {rating}
            {cred.totalReviews > 0 && (
              <span style={{ color: 'var(--ink-tertiary)', fontWeight: 400 }}>
                ({cred.totalReviews})
              </span>
            )}
          </span>
          <span className="metric-dot">·</span>
          <span>
            <strong style={{ color: 'var(--ink-primary)', fontWeight: 600 }}>{score}%</strong>{' '}
            {t('credibility').toLowerCase()}
          </span>
          <span className="metric-dot">·</span>
          <span style={{ color: 'var(--ink-tertiary)' }}>
            {typeof ustad.distanceKm === 'number'
              ? `${ustad.distanceKm} km · ${ustad.area}`
              : `${ustad.area}, ${ustad.city}`}
          </span>
        </div>

        {/* Restrained 2-line Overview */}
        <p className="ustad-bio-excerpt">
          {lang === 'ur' && ustad.bioUr ? ustad.bioUr : ustad.bio}
        </p>

        {/* Sleek Custom Audio Waveform if Voice Bio exists */}
        {ustad.voiceBioUrl && (
          <div style={{ marginTop: '12px' }}>
            <AudioWavePlayer src={ustad.voiceBioUrl} compact />
          </div>
        )}

        {/* Quiet Monochrome Skill Tags (Max 3 — Zero Border Clutter) */}
        {Array.isArray(ustad.skills) && ustad.skills.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '14px' }}>
            {ustad.skills.slice(0, 3).map((skill) => (
              <span key={skill} className="tag-quiet">
                {skill}
              </span>
            ))}
            {ustad.skills.length > 3 && (
              <span className="tag-quiet" style={{ color: 'var(--ink-tertiary)' }}>
                +{ustad.skills.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Hairline Action Footer */}
      <div className="ustad-card-foot">
        <div>
          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--ink-primary)' }}>
            PKR {ustad.startingVisitFeePkr || 500}
          </span>
          <span style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)', marginLeft: '5px' }}>
            visit · direct
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link
            to={`/book/${ustad._id}`}
            className="btn-text"
            style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-secondary)' }}
          >
            Book
          </Link>
          <Link to={`/provider/${ustad._id}`} className="btn btn-secondary btn-sm">
            <span>View profile</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
