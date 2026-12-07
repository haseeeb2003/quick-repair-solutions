import React from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Star,
  Heart,
  Clock,
  Award,
  Volume2,
  Repeat
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resolveMediaUrl } from '../api/client';
import TradeIcon from './TradeIcon';

export default function UstadCard({ ustad }) {
  const { user, toggleSavedItem, trades, lang, t } = useApp();

  const isSaved = (user?.savedLaborers || []).some((id) => String(id) === String(ustad._id));
  const tradeMeta = trades.find((tr) => tr.id === ustad.primaryTrade);
  const cred = ustad.credibility || {};
  const score = cred.score ?? 72;
  const rating = cred.averageRating ? cred.averageRating.toFixed(1) : 'New';

  return (
    <article
      className="qrs-card qrs-card-hover"
      style={{
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '14px'
      }}
    >
      <div>
        {/* Header Zone — Upwork Talent Identity */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <img
              src={resolveMediaUrl(ustad.avatarUrl)}
              alt={ustad.fullName}
              width="60"
              height="60"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/brand/default-avatar.svg';
              }}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid var(--qrs-border-light)'
              }}
            />
            <span
              title={ustad.isAvailableNow ? 'Available Now' : 'Busy'}
              style={{
                position: 'absolute',
                bottom: '2px',
                right: '2px',
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                background: ustad.isAvailableNow ? '#14A800' : '#9ca3af',
                border: '2.5px solid #ffffff'
              }}
            />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                flexWrap: 'wrap'
              }}
            >
              <Link
                to={`/ustad/${ustad._id}`}
                style={{
                  fontWeight: 700,
                  fontSize: '16.5px',
                  color: 'var(--qrs-ink)'
                }}
              >
                {ustad.fullName}
              </Link>
              {ustad.verification?.isIdentityVerified && (
                <CheckCircle2
                  size={16}
                  color="var(--qrs-green)"
                  title="CNIC & Trade Verified"
                />
              )}
            </div>

            <p
              style={{
                fontSize: '13.5px',
                fontWeight: 600,
                color: 'var(--qrs-muted)',
                marginTop: '2px'
              }}
            >
              {ustad.profession || (tradeMeta ? tradeMeta.nameEn : 'Skilled Trade Ustad')}
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '6px',
                marginTop: '7px'
              }}
            >
              {cred.tier && (
                <span
                  className={`badge ${
                    cred.tier === 'Top Rated Pro' ? 'badge-gold' : 'badge-green'
                  }`}
                >
                  <Award size={12} />
                  {cred.tier}
                </span>
              )}
              {tradeMeta && (
                <span className="badge badge-neutral">
                  <TradeIcon tradeId={tradeMeta.id} size={12} />
                  {lang === 'ur' ? tradeMeta.nameUr : tradeMeta.nameEn}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleSavedItem('laborer', ustad._id)}
            aria-label="Save Ustad"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              border: '1px solid var(--qrs-border)',
              background: isSaved ? 'var(--qrs-green-soft)' : '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Heart
              size={17}
              color={isSaved ? 'var(--qrs-green)' : '#6b7280'}
              fill={isSaved ? 'var(--qrs-green)' : 'none'}
            />
          </button>
        </div>

        {/* Metrics Bar — Proximity, Credibility, Rating & Direct Rate */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px 14px',
            marginTop: '14px',
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'var(--qrs-bg)',
            border: '1px solid var(--qrs-border-light)',
            fontSize: '12.8px'
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontWeight: 700,
              color: 'var(--qrs-green-dark)'
            }}
          >
            <MapPin size={14} color="var(--qrs-green)" />
            {typeof ustad.distanceKm === 'number'
              ? `${ustad.distanceKm} ${t('awayKm')} • ${ustad.area}`
              : `${ustad.area}, ${ustad.city}`}
          </span>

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
            {rating}
            {cred.totalReviews > 0 && (
              <span style={{ color: 'var(--qrs-muted)', fontWeight: 500 }}>
                ({cred.totalReviews})
              </span>
            )}
          </span>

          <span style={{ fontWeight: 700, color: 'var(--qrs-ink)' }}>
            {score}% {t('credibility')}
          </span>

          {cred.repeatClients > 0 && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                color: 'var(--qrs-muted)'
              }}
            >
              <Repeat size={13} /> {cred.repeatClients} repeat
            </span>
          )}
        </div>

        {/* Bio Snippet */}
        <p
          style={{
            marginTop: '12px',
            fontSize: '13.5px',
            color: 'var(--qrs-text)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}
        >
          {lang === 'ur' && ustad.bioUr ? ustad.bioUr : ustad.bio}
        </p>

        {/* Inline Voice Bio Player if present */}
        {ustad.voiceBioUrl && (
          <div
            style={{
              marginTop: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 10px',
              borderRadius: '8px',
              background: 'var(--qrs-green-tint)'
            }}
          >
            <Volume2 size={15} color="var(--qrs-green)" />
            <span style={{ fontSize: '12px', fontWeight: 600 }}>Voice Intro:</span>
            <audio
              controls
              src={resolveMediaUrl(ustad.voiceBioUrl)}
              style={{ height: '28px', flex: 1, maxWidth: '210px' }}
            />
          </div>
        )}

        {/* Skill Tag Cloud */}
        {Array.isArray(ustad.skills) && ustad.skills.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '6px',
              marginTop: '12px'
            }}
          >
            {ustad.skills.slice(0, 4).map((skill) => (
              <span key={skill} className="skill-chip">
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer Zone — Direct Rate & Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          paddingTop: '12px',
          borderTop: '1px solid var(--qrs-border-light)',
          flexWrap: 'wrap'
        }}
      >
        <div>
          <div style={{ fontSize: '11.5px', color: 'var(--qrs-muted)' }}>
            {t('visitEstimate')} (Direct)
          </div>
          <div style={{ fontWeight: 800, fontSize: '16px', color: 'var(--qrs-ink)' }}>
            PKR {ustad.startingVisitFeePkr || 500}
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--qrs-green)',
                marginLeft: '5px'
              }}
            >
              • 0% Fee
            </span>
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '11.5px',
              color: ustad.isAvailableNow ? 'var(--qrs-green-dark)' : 'var(--qrs-muted)'
            }}
          >
            <Clock size={12} />
            {ustad.isAvailableNow
              ? `${t('availableNow')} • ~${cred.avgResponseMinutes || 10}m reply`
              : t('busyStatus')}
          </div>
        </div>

        <Link to={`/ustad/${ustad._id}`} className="btn btn-primary btn-sm">
          {t('viewProfile')}
        </Link>
      </div>
    </article>
  );
}
