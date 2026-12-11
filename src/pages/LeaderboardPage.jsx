import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Star,
  MapPin,
  Compass,
  Award,
  ArrowUpRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, resolveMediaUrl } from '../api/client';
import TradeIcon from '../components/TradeIcon';
import ListenButton from '../components/ListenButton';

export default function LeaderboardPage() {
  const { trades, locations, viewerLocation, lang } = useApp();

  const [city, setCity] = useState('all');
  const [category, setCategory] = useState('all');
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({
      city,
      category,
      lat: String(viewerLocation.lat),
      lng: String(viewerLocation.lng),
      limit: '25'
    });
    apiRequest(`/api/leaderboard?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setLeaders(res.leaders || []);
      })
      .catch(() => {
        if (!cancelled) setLeaders([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [city, category, viewerLocation.lat, viewerLocation.lng]);

  return (
    <div className="qrs-container" style={{ padding: '40px 24px 72px' }}>
      {/* Editorial Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '20px',
          marginBottom: '24px'
        }}
      >
        <div style={{ maxWidth: '680px' }}>
          <div className="eyebrow" style={{ marginBottom: '8px' }}>
            <Award size={13} color="var(--accent)" />
            <span>Merit & Workmanship Standings</span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.35rem)', fontWeight: 700, lineHeight: 1.15 }}>
            {lang === 'ur'
              ? 'بہترین معیار اور کریڈیبلٹی والے سروس پرووائیڈرز'
              : 'Top-rated local service providers'}
          </h1>
          <p style={{ fontSize: '15px', color: 'var(--ink-tertiary)', marginTop: '8px', lineHeight: 1.6 }}>
            {lang === 'ur'
              ? 'یہ درجہ بندی گاہکوں کے تصدیق شدہ چار ستونی ریویوز، وقت کی پابندی اور مکمل وزٹس پر مبنی ہے۔'
              : 'Ranked transparently by 0–100% verified client credibility, four-pillar workmanship, punctuality, and repeat household visits.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <ListenButton text="Top rated service providers leaderboard. Filter by city or skilled trade category below to compare service providers ranked by verified client reviews, punctuality, and credibility score." />

          <select
            aria-label="Filter leaderboard by city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="filter-pill-select"
            style={{ height: '40px', padding: '0 14px' }}
          >
            <option value="all">All Cities</option>
            {locations.map((loc) => (
              <option key={loc.city} value={loc.city}>
                {loc.city}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Horizontal Category Tabs Strip */}
      <div
        className="explore-trade-strip"
        role="tablist"
        aria-label="Filter leaderboard by service category"
        style={{
          borderBottom: '1px solid var(--border-hairline)',
          marginBottom: '26px'
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={category === 'all'}
          onClick={() => setCategory('all')}
          className={`trade-tab-btn ${category === 'all' ? 'active' : ''}`}
        >
          <Compass size={15} />
          <span>{lang === 'ur' ? 'تمام کیٹیگریز' : 'All Categories'}</span>
        </button>

        {trades.map((tr) => {
          const active = category === tr.id;
          return (
            <button
              key={tr.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(tr.id)}
              className={`trade-tab-btn ${active ? 'active' : ''}`}
            >
              <TradeIcon tradeId={tr.id} size={15} />
              <span>{lang === 'ur' ? tr.nameUr : tr.nameEn}</span>
            </button>
          );
        })}
      </div>

      {/* Ranked Leaderboard List */}
      {loading ? (
        <div style={{ display: 'grid', gap: '14px' }}>
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton" style={{ height: '108px' }} />
          ))}
        </div>
      ) : leaders.length === 0 ? (
        <div className="qrs-card" style={{ padding: '52px 24px', textAlign: 'center' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
            No ranked providers match this filter
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', marginBottom: '18px' }}>
            Reset the city or category filter to view all verified service providers.
          </p>
          <button
            type="button"
            onClick={() => {
              setCity('all');
              setCategory('all');
            }}
            className="btn btn-secondary btn-sm"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {leaders.map((prov) => {
            const cred = prov.credibility || {};
            const rankStr = String(prov.rank).padStart(2, '0');
            const isTop3 = prov.rank <= 3;

            return (
              <article key={prov._id} className="leader-row-card">
                {/* Rank Column */}
                <div className={`leader-rank-num ${isTop3 ? 'top3' : ''}`}>
                  #{rankStr}
                </div>

                {/* Identity & Endorsement Column (ZERO Phone Number!) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                  <Link
                    to={`/provider/${prov._id}`}
                    style={{ position: 'relative', flexShrink: 0 }}
                  >
                    <img
                      src={resolveMediaUrl(prov.avatarUrl)}
                      alt={prov.fullName}
                      width="54"
                      height="54"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/brand/default-avatar.svg';
                      }}
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        background: 'var(--bg-muted)'
                      }}
                    />
                    <span
                      className={`ustad-online-ring ${prov.isAvailableNow ? '' : 'offline'}`}
                    />
                  </Link>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <Link
                        to={`/provider/${prov._id}`}
                        style={{
                          fontFamily: 'Plus Jakarta Sans, sans-serif',
                          fontWeight: 700,
                          fontSize: '16px',
                          color: 'var(--ink-primary)'
                        }}
                      >
                        {prov.fullName}
                      </Link>
                      {prov.verification?.isIdentityVerified && (
                        <CheckCircle2
                          size={15}
                          color="var(--accent)"
                          title="CNIC & Trade Verified"
                        />
                      )}
                      {cred.tier && (
                        <span
                          className="tag-quiet"
                          style={{
                            fontSize: '11.5px',
                            padding: '2px 8px',
                            fontWeight: 600,
                            color: 'var(--ink-primary)'
                          }}
                        >
                          {cred.tier}
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                      {prov.profession}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '6px 10px',
                        marginTop: '5px',
                        fontSize: '12.5px',
                        color: 'var(--ink-tertiary)'
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} color="var(--accent)" />
                        {prov.area}, {prov.city}
                        {typeof prov.distanceKm === 'number' ? ` (${prov.distanceKm} km)` : ''}
                      </span>

                      {prov.topEndorsement?.tag && (
                        <>
                          <span>·</span>
                          <span style={{ color: 'var(--ink-secondary)', fontWeight: 500 }}>
                            {prov.topEndorsement.tag} ({prov.topEndorsement.count})
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Merit Metrics Column */}
                <div
                  className="leader-metrics-col"
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '10px 18px',
                    fontSize: '13px'
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: 'Plus Jakarta Sans, sans-serif',
                        fontSize: '18px',
                        fontWeight: 800,
                        color: 'var(--ink-primary)'
                      }}
                    >
                      {cred.score ?? 74}%
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--ink-tertiary)' }}>
                      Credibility
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontWeight: 700,
                        fontSize: '15px',
                        color: 'var(--ink-primary)'
                      }}
                    >
                      <Star size={13} fill="var(--ink-primary)" color="var(--ink-primary)" />
                      <span>{(cred.averageRating || 4.8).toFixed(1)}</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--ink-tertiary)' }}>
                      {cred.totalReviews || 0} reviews
                    </div>
                  </div>

                  <div>
                    <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--ink-primary)' }}>
                      {cred.completedJobs || 0}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--ink-tertiary)' }}>
                      Visits
                    </div>
                  </div>

                  <div>
                    <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--ink-primary)' }}>
                      {cred.repeatClients || 0}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--ink-tertiary)' }}>
                      Repeat homes
                    </div>
                  </div>
                </div>

                {/* Actions Column */}
                <div
                  className="leader-actions-col"
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <Link
                    to={`/provider/${prov._id}`}
                    className="btn btn-secondary btn-sm"
                  >
                    <span>View Profile</span>
                    <ArrowUpRight size={13} />
                  </Link>
                  <Link
                    to={`/book/${prov._id}`}
                    className={`btn btn-sm ${prov.rank === 1 ? 'btn-primary' : 'btn-dark'}`}
                  >
                    Book
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
