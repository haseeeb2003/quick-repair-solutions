import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Navigation,
  ArrowRight,
  ArrowUpRight,
  Compass
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../api/client';
import UstadCard from '../components/UstadCard';
import TradeIcon from '../components/TradeIcon';
import ListenButton from '../components/ListenButton';

export default function HomePage() {
  const {
    trades,
    viewerLocation,
    setLocationModalOpen,
    detectBrowserGps,
    lang,
    t
  } = useApp();

  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [nearbyProviders, setNearbyProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [howTab, setHowTab] = useState('client');

  useEffect(() => {
    let cancelled = false;
    setLoadingProviders(true);
    const params = new URLSearchParams({
      lat: String(viewerLocation.lat),
      lng: String(viewerLocation.lng),
      radiusKm: 'all',
      sort: 'smart_match',
      limit: '6'
    });
    if (activeCategory !== 'all') {
      params.set('category', activeCategory);
    }
    apiRequest(`/api/providers?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setNearbyProviders(res.providers || res.ustads || []);
      })
      .catch(() => {
        if (!cancelled) setNearbyProviders([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingProviders(false);
      });
    return () => {
      cancelled = true;
    };
  }, [viewerLocation.lat, viewerLocation.lng, activeCategory]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  return (
    <div>
      {/* Editorial White Hero */}
      <section className="home-hero">
        <div className="qrs-container home-hero-grid">
          <div>
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              <span>
                {lang === 'ur'
                  ? 'مقامی تصدیق شدہ سروس پرووائیڈرز · بغیر کسی کمیشن کے'
                  : 'Verified Service Providers · Zero Platform Commission'}
              </span>
            </div>

            <h1 className="home-hero-title">
              {lang === 'ur'
                ? 'اپنے علاقے کے قابلِ اعتماد سروس پرووائیڈرز کی خدمات باآسانی بک کریں۔'
                : 'Book trusted local service providers closest to your doorstep.'}
            </h1>

            <p className="home-hero-sub">
              {lang === 'ur'
                ? 'الیکٹریشن، پلمبر، اے سی مکینک، کارپینٹر اور راج مستری — فاصلے اور پچھلے گاہکوں کے معیار کے مطابق ترتیب شدہ۔ آن لائن ادائیگی کے بغیر۔'
                : 'Electricians, plumbers, AC technicians, carpenters, and masons — ranked transparently by distance from your street and verified client workmanship.'}
            </p>

            {/* Unified Segmented Search Capsule */}
            <form onSubmit={handleHeroSearch} className="unified-search">
              <div className="unified-search-field">
                <Search size={18} color="var(--ink-tertiary)" style={{ flexShrink: 0 }} />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                />
              </div>

              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="unified-search-loc"
              >
                <MapPin size={15} color="var(--accent)" />
                <span>{viewerLocation.area}</span>
              </button>

              <button type="submit" className="btn btn-primary">
                <span>{lang === 'ur' ? 'تلاش کریں' : 'Search'}</span>
              </button>
            </form>

            {/* Quiet Text Suggestions & GPS Trigger */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '8px 16px',
                marginTop: '18px',
                fontSize: '13px',
                color: 'var(--ink-tertiary)'
              }}
            >
              <button
                type="button"
                onClick={() => detectBrowserGps()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontWeight: 600,
                  color: 'var(--ink-primary)'
                }}
              >
                <Navigation size={13} color="var(--accent)" />
                <span>{t('useMyGps')}</span>
              </button>

              <span>·</span>

              <span>Popular:</span>
              {trades.slice(0, 4).map((tr) => (
                <Link
                  key={tr.id}
                  to={`/explore?category=${tr.id}`}
                  style={{
                    color: 'var(--ink-secondary)',
                    textDecoration: 'underline',
                    textDecorationColor: 'var(--border-subtle)',
                    textUnderlineOffset: '3px'
                  }}
                >
                  {lang === 'ur' ? tr.nameUr : tr.nameEn}
                </Link>
              ))}
            </div>
          </div>

          {/* Right Editorial Photography + Architectural Hairline Ledger */}
          <div className="hero-visual-frame">
            <img
              src="/assets/hero/hero-craftsmen.webp"
              alt="Pakistani master electrician and plumber"
              width="640"
              height="420"
            />
            <div className="hero-ledger-bar">
              <div className="hero-ledger-cell">
                <div className="hero-ledger-val">9 Trades</div>
                <div className="hero-ledger-lbl">Hard-labor specialists</div>
              </div>
              <div className="hero-ledger-cell">
                <div className="hero-ledger-val">GPS Ranked</div>
                <div className="hero-ledger-lbl">Nearest pros surface first</div>
              </div>
              <div className="hero-ledger-cell">
                <div className="hero-ledger-val">Rs. 0 Fee</div>
                <div className="hero-ledger-lbl">Direct settlement on site</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closest Local Service Providers with Inline Category Tabs */}
      <section style={{ padding: '64px 0 40px' }}>
        <div className="qrs-container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '16px',
              marginBottom: '16px'
            }}
          >
            <div>
              <div className="eyebrow" style={{ marginBottom: '6px' }}>
                Near {viewerLocation.area}, {viewerLocation.city}
              </div>
              <h2 style={{ fontSize: '26px', fontWeight: 700 }}>
                Closest service providers near you
              </h2>
            </div>

            <Link
              to={activeCategory === 'all' ? '/explore' : `/explore?category=${activeCategory}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--ink-primary)'
              }}
            >
              <span>View all on map</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {/* Interactive Horizontal Category Tabs Strip */}
          <div
            className="explore-trade-strip"
            role="tablist"
            aria-label="Filter nearby service providers by category"
            style={{
              borderBottom: '1px solid var(--border-hairline)',
              marginBottom: '26px',
              paddingTop: '4px'
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`trade-tab-btn ${activeCategory === 'all' ? 'active' : ''}`}
            >
              <Compass size={15} />
              <span>{lang === 'ur' ? 'تمام کیٹیگریز' : 'All Categories'}</span>
            </button>

            {trades.map((tr) => {
              const isSelected = activeCategory === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(tr.id)}
                  className={`trade-tab-btn ${isSelected ? 'active' : ''}`}
                >
                  <TradeIcon tradeId={tr.id} size={15} />
                  <span>{lang === 'ur' ? tr.nameUr : tr.nameEn}</span>
                </button>
              );
            })}
          </div>

          {loadingProviders ? (
            <div className="grid-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton" style={{ height: '270px' }} />
              ))}
            </div>
          ) : nearbyProviders.length === 0 ? (
            <div
              className="qrs-card"
              style={{ padding: '44px 24px', textAlign: 'center' }}
            >
              <p style={{ fontSize: '15px', color: 'var(--ink-secondary)', marginBottom: '14px' }}>
                No service providers found in this category right now.
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className="btn btn-secondary btn-sm"
              >
                Show all categories
              </button>
            </div>
          ) : (
            <div className="grid-3">
              {nearbyProviders.map((u) => (
                <UstadCard key={u._id} ustad={u} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* All 9 Hard-Labor Categories — Editorial Photography Grid */}
      <section style={{ padding: '44px 0 72px' }}>
        <div className="qrs-container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              marginBottom: '28px',
              flexWrap: 'wrap',
              gap: '12px'
            }}
          >
            <div>
              <div className="eyebrow" style={{ marginBottom: '6px' }}>
                Categories
              </div>
              <h2 style={{ fontSize: '26px', fontWeight: 700 }}>
                Browse by skilled trade
              </h2>
            </div>
            <span style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
              Exclusively on-site physical & residential trades
            </span>
          </div>

          <div className="grid-trades">
            {trades.map((tr) => (
              <Link
                key={tr.id}
                to={`/explore?category=${tr.id}`}
                className="trade-tile"
              >
                <div className="trade-tile-media">
                  <img
                    src={tr.image}
                    alt={tr.nameEn}
                    width="420"
                    height="262"
                    loading="lazy"
                  />
                </div>
                <div className="trade-tile-title">
                  <span>{lang === 'ur' ? tr.nameUr : tr.nameEn}</span>
                  <ArrowUpRight size={15} color="var(--ink-tertiary)" />
                </div>
                <p className="trade-tile-sub">
                  {lang === 'ur' ? tr.shortDescUr : tr.shortDescEn}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Architectural Stone Section — How It Works (Client vs Craftsman) */}
      <section
        style={{
          background: 'var(--bg-stone)',
          borderTop: '1px solid var(--border-hairline)',
          borderBottom: '1px solid var(--border-hairline)',
          padding: '72px 0'
        }}
      >
        <div className="qrs-container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '20px',
              marginBottom: '36px'
            }}
          >
            <div>
              <div className="eyebrow" style={{ marginBottom: '6px' }}>
                How QuickRepair Works
              </div>
              <h2 style={{ fontSize: '26px', fontWeight: 700 }}>
                Simple for households. Effortless for craftsmen.
              </h2>
            </div>

            <div style={{ display: 'inline-flex', background: '#ffffff', padding: '4px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => setHowTab('client')}
                style={{
                  padding: '7px 16px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '13px',
                  fontWeight: 600,
                  background: howTab === 'client' ? 'var(--ink-primary)' : 'transparent',
                  color: howTab === 'client' ? '#ffffff' : 'var(--ink-secondary)'
                }}
              >
                For Homeowners
              </button>
              <button
                type="button"
                onClick={() => setHowTab('laborer')}
                style={{
                  padding: '7px 16px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '13px',
                  fontWeight: 600,
                  background: howTab === 'laborer' ? 'var(--ink-primary)' : 'transparent',
                  color: howTab === 'laborer' ? '#ffffff' : 'var(--ink-secondary)'
                }}
              >
                For Service Providers
              </button>
            </div>
          </div>

          {howTab === 'client' ? (
            <div className="grid-3">
              {[
                {
                  num: '01',
                  title: 'Anchor your neighborhood',
                  desc: 'Use one-tap GPS or choose your neighborhood so craftsmen closest to your street surface first with exact distance.'
                },
                {
                  num: '02',
                  title: 'Verify credibility & past work',
                  desc: 'Inspect 0–100% credibility scores, four-pillar ratings (workmanship, punctuality, behavior, fair pricing), and voice introductions.'
                },
                {
                  num: '03',
                  title: 'Connect free & settle on site',
                  desc: 'Schedule in seconds with zero online payment walls. Communicate on the platform and settle directly on-site after work.'
                }
              ].map((item) => (
                <div key={item.num} className="qrs-card" style={{ padding: '26px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <span style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '13px', fontWeight: 700, color: 'var(--ink-tertiary)' }}>
                      {item.num}
                    </span>
                    <ListenButton text={`${item.title}. ${item.desc}`} />
                  </div>
                  <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '8px' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', lineHeight: 1.6 }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid-3">
              {[
                {
                  num: '01',
                  title: 'Register with mobile number only',
                  desc: 'No email required. Select your trade photograph, tap your skill buttons, and record a 30-second voice introduction instead of typing.'
                },
                {
                  num: '02',
                  title: 'Audio & Urdu guidance everywhere',
                  desc: 'Switch to Urdu in one tap and use the Listen speaker button on any screen to hear instructions read aloud clearly.'
                },
                {
                  num: '03',
                  title: 'Keep 100% of your hard-earned pay',
                  desc: 'QuickRepair deducts zero commission. Deliver punctual, clean work to earn Top Rated status and steady local clients.'
                }
              ].map((item) => (
                <div key={item.num} className="qrs-card" style={{ padding: '26px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <span style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '13px', fontWeight: 700, color: 'var(--accent)' }}>
                      {item.num}
                    </span>
                    <ListenButton text={`${item.title}. ${item.desc}`} />
                  </div>
                  <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '8px' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', lineHeight: 1.6 }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Restrained Dark Editorial CTA */}
      <section style={{ padding: '64px 0 0' }}>
        <div className="qrs-container">
          <div
            style={{
              background: '#181818',
              color: '#ffffff',
              borderRadius: 'var(--radius-lg)',
              padding: '48px 44px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '28px'
            }}
          >
            <div style={{ maxWidth: '580px' }}>
              <div className="eyebrow" style={{ color: '#9c9c94', marginBottom: '10px' }}>
                For Service Providers
              </div>
              <h2 style={{ color: '#ffffff', fontSize: '28px', fontWeight: 700, marginBottom: '10px' }}>
                Grow your daily work in your own neighborhood.
              </h2>
              <p style={{ color: '#b5b5ad', fontSize: '15px', lineHeight: 1.6 }}>
                Register in under a minute with your mobile phone number, voice bio, and area pin.
                Free forever for craftsmen.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link to="/signup?role=laborer" className="btn btn-primary btn-lg">
                <span>{t('joinAsUstad')}</span>
              </Link>
              <Link
                to="/explore"
                className="btn btn-lg"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.18)'
                }}
              >
                <span>Browse directory</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
