import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Navigation,
  ShieldCheck,
  Award,
  Mic,
  ArrowRight,
  CheckCircle2,
  Star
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
  const [nearbyUstads, setNearbyUstads] = useState([]);
  const [loadingUstads, setLoadingUstads] = useState(true);
  const [howTab, setHowTab] = useState('client');

  useEffect(() => {
    setLoadingUstads(true);
    const params = new URLSearchParams({
      lat: String(viewerLocation.lat),
      lng: String(viewerLocation.lng),
      radiusKm: 'all',
      sort: 'smart_match',
      limit: '6'
    });
    apiRequest(`/api/ustads?${params.toString()}`)
      .then((res) => setNearbyUstads(res.ustads || []))
      .catch(() => setNearbyUstads([]))
      .finally(() => setLoadingUstads(false));
  }, [viewerLocation.lat, viewerLocation.lng]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  return (
    <div>
      {/* Hero Section — Upwork Clean Split Layout */}
      <section
        style={{
          background: '#ffffff',
          borderBottom: '1px solid var(--qrs-border-light)',
          padding: '44px 0 54px'
        }}
      >
        <div
          className="qrs-container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '36px',
            alignItems: 'center'
          }}
        >
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
              <span className="badge badge-green">
                <ShieldCheck size={13} /> {t('freeDirectBadge')}
              </span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(28px, 4vw, 44px)',
                fontWeight: 800,
                color: 'var(--qrs-ink)',
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
                marginBottom: '16px'
              }}
            >
              {lang === 'ur' ? (
                <>
                  اپنے گھر کے سب سے قریبی اور قابلِ اعتماد{' '}
                  <span style={{ color: 'var(--qrs-green)' }}>ہنرمند استاد</span> سے براہِ راست جڑیں
                </>
              ) : (
                <>
                  Connect Directly with the Closest Trusted{' '}
                  <span style={{ color: 'var(--qrs-green)' }}>Skilled Ustads</span> Near Your
                  Doorstep
                </>
              )}
            </h1>

            <p
              style={{
                fontSize: '16px',
                color: 'var(--qrs-muted)',
                marginBottom: '22px',
                maxWidth: '560px'
              }}
            >
              {lang === 'ur'
                ? 'الیکٹریشن، پلمبر، اے سی مکینک، کارپینٹر اور راج مستری — ریٹنگ اور فاصلے کے حساب سے بہترین کاریگر چنیں۔ آن لائن کوئی کمیشن یا پیمنٹ نہیں!'
                : 'Electricians, Plumbers, AC Mechanics, Carpenters, Masons & Welders — ranked by proximity to your home and verified client credibility. Zero online payment or commission.'}
            </p>

            {/* Search Box */}
            <form
              onSubmit={handleHeroSearch}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                padding: '8px',
                borderRadius: '16px',
                background: 'var(--qrs-bg)',
                border: '1.5px solid var(--qrs-border)',
                marginBottom: '14px'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  flex: '1 1 220px',
                  paddingLeft: '8px'
                }}
              >
                <Search size={19} color="var(--qrs-green)" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    outline: 'none',
                    width: '100%',
                    minHeight: '42px',
                    color: 'var(--qrs-ink)',
                    fontWeight: 500
                  }}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                <span>{t('searchBtn')}</span>
              </button>
            </form>

            {/* Location Proximity Bar */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '10px',
                fontSize: '13.5px'
              }}
            >
              <button
                type="button"
                onClick={() => detectBrowserGps()}
                className="btn btn-outline btn-sm"
              >
                <Navigation size={14} />
                <span>{t('useMyGps')}</span>
              </button>

              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="btn btn-ghost btn-sm"
              >
                <MapPin size={14} color="var(--qrs-green)" />
                <span>
                  Showing near: <strong>{viewerLocation.area}, {viewerLocation.city}</strong>
                </span>
              </button>
            </div>

            {/* Quick Trade Pills */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '7px',
                marginTop: '18px'
              }}
            >
              {trades.slice(0, 5).map((tr) => (
                <Link
                  key={tr.id}
                  to={`/explore?category=${tr.id}`}
                  className="skill-chip"
                  style={{ background: '#fff' }}
                >
                  <TradeIcon tradeId={tr.id} size={13} />
                  <span>{lang === 'ur' ? tr.nameUr : tr.nameEn}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Right Hero Visual Card */}
          <div>
            <div
              className="qrs-card"
              style={{
                overflow: 'hidden',
                padding: '12px',
                background: 'var(--qrs-green-tint)',
                borderColor: 'var(--qrs-green-border)'
              }}
            >
              <img
                src="/assets/hero/hero-craftsmen.webp"
                alt="Skilled Pakistani Electrician and Plumber"
                width="640"
                height="400"
                style={{
                  width: '100%',
                  height: 'auto',
                  borderRadius: '12px',
                  objectFit: 'cover'
                }}
              />
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '10px',
                  marginTop: '12px',
                  textAlign: 'center'
                }}
              >
                <div
                  style={{
                    background: '#fff',
                    padding: '10px 8px',
                    borderRadius: '10px',
                    border: '1px solid var(--qrs-border-light)'
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: '18px', color: 'var(--qrs-green)' }}>
                    9 Trades
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--qrs-muted)' }}>
                    Hard-Labor Only
                  </div>
                </div>
                <div
                  style={{
                    background: '#fff',
                    padding: '10px 8px',
                    borderRadius: '10px',
                    border: '1px solid var(--qrs-border-light)'
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: '18px', color: 'var(--qrs-ink)' }}>
                    GPS Ranked
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--qrs-muted)' }}>
                    Closest First
                  </div>
                </div>
                <div
                  style={{
                    background: '#fff',
                    padding: '10px 8px',
                    borderRadius: '10px',
                    border: '1px solid var(--qrs-border-light)'
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: '18px', color: 'var(--qrs-green)' }}>
                    Rs. 0 Fee
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--qrs-muted)' }}>
                    Direct Pay on Site
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closest Top-Credibility Ustads Near Viewer */}
      <section style={{ padding: '48px 0 24px' }}>
        <div className="qrs-container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '12px',
              marginBottom: '22px'
            }}
          >
            <div>
              <span className="badge badge-green" style={{ marginBottom: '6px' }}>
                <MapPin size={12} /> Nearest to {viewerLocation.area}, {viewerLocation.city}
              </span>
              <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                Top Local Skilled Ustads Near You
              </h2>
              <p style={{ fontSize: '14px', color: 'var(--qrs-muted)' }}>
                Sorted automatically by closest distance to your location + verified client
                credibility score.
              </p>
            </div>

            <Link to="/explore" className="btn btn-outline btn-sm">
              <span>Explore All on Map & List</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {loadingUstads ? (
            <div className="grid-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton" style={{ height: '280px' }} />
              ))}
            </div>
          ) : (
            <div className="grid-3">
              {nearbyUstads.map((u) => (
                <UstadCard key={u._id} ustad={u} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* All 9 Hard-Labor Skilled Categories */}
      <section style={{ padding: '40px 0' }}>
        <div className="qrs-container">
          <div style={{ marginBottom: '22px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
              Browse by Hard-Labor Trade Category
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--qrs-muted)' }}>
              Dedicated strictly to real-world household & building skilled trades — tap any trade to
              see nearby Ustads.
            </p>
          </div>

          <div className="grid-trades">
            {trades.map((tr) => (
              <Link
                key={tr.id}
                to={`/explore?category=${tr.id}`}
                className="qrs-card qrs-card-hover"
                style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
              >
                <div style={{ height: '160px', position: 'relative', background: '#e7efe7' }}>
                  <img
                    src={tr.image}
                    alt={tr.nameEn}
                    width="420"
                    height="160"
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <span
                    className="badge"
                    style={{
                      position: 'absolute',
                      bottom: '10px',
                      left: '10px',
                      background: 'rgba(0, 30, 0, 0.85)',
                      color: '#fff'
                    }}
                  >
                    Visit from PKR {tr.defaultVisitFeePkr}
                  </span>
                </div>

                <div style={{ padding: '16px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontWeight: 700,
                      fontSize: '16px',
                      color: 'var(--qrs-ink)',
                      marginBottom: '4px'
                    }}
                  >
                    <span
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        background: 'var(--qrs-green-soft)',
                        color: 'var(--qrs-green)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <TradeIcon tradeId={tr.id} size={17} />
                    </span>
                    <span>{lang === 'ur' ? tr.nameUr : tr.nameEn}</span>
                  </div>
                  <p style={{ fontSize: '13px', color: 'var(--qrs-muted)', marginTop: '4px' }}>
                    {lang === 'ur' ? tr.shortDescUr : tr.shortDescEn}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Guided How-It-Works Section (Client vs Low-Literacy Laborer Flow) */}
      <section
        style={{
          background: '#ffffff',
          borderTop: '1px solid var(--qrs-border-light)',
          borderBottom: '1px solid var(--qrs-border-light)',
          padding: '52px 0'
        }}
      >
        <div className="qrs-container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '14px',
              marginBottom: '26px'
            }}
          >
            <div>
              <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                Simple, Fast & Built for Everyone
              </h2>
              <p style={{ fontSize: '14px', color: 'var(--qrs-muted)' }}>
                Whether you need an urgent repair or you are a skilled Ustad looking for more local
                work.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setHowTab('client')}
                className={`btn btn-sm ${howTab === 'client' ? 'btn-primary' : 'btn-ghost'}`}
              >
                For Homeowners / Clients
              </button>
              <button
                type="button"
                onClick={() => setHowTab('laborer')}
                className={`btn btn-sm ${howTab === 'laborer' ? 'btn-primary' : 'btn-ghost'}`}
              >
                For Skilled Ustads / کاریگر
              </button>
            </div>
          </div>

          {howTab === 'client' ? (
            <div className="grid-3">
              {[
                {
                  step: 'Step 1',
                  title: 'Share Location & Pick a Trade',
                  desc: 'Tap GPS or choose your neighborhood so Ustads closest to your street show up first with exact distance in km.'
                },
                {
                  step: 'Step 2',
                  title: 'Check Credibility & Past Clients',
                  desc: 'Compare 0–100% Credibility Scores, 4-pillar ratings (Workmanship, Punctuality, Behavior, Fair Rate), and listen to Voice Intros.'
                },
                {
                  step: 'Step 3',
                  title: 'Book Free & Settle Directly on Site',
                  desc: 'Schedule an urgent or timed visit for Rs. 0 platform fee. Pay the Ustad directly after inspecting the completed repair.'
                }
              ].map((item) => (
                <div key={item.step} className="qrs-card" style={{ padding: '22px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '10px'
                    }}
                  >
                    <span className="badge badge-green">{item.step}</span>
                    <ListenButton text={`${item.title}. ${item.desc}`} />
                  </div>
                  <h3 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--qrs-ink)', marginBottom: '6px' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)' }}>{item.desc}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid-3">
              {[
                {
                  step: '1 — No Email Needed',
                  title: 'Register with Just Your Mobile Number',
                  desc: 'Tap your trade picture, select your skill buttons, and record a 30-second voice introduction instead of typing long forms!'
                },
                {
                  step: '2 — Get Nearby Jobs',
                  title: 'Turn On "Available Now" & Hear Alerts',
                  desc: 'Clients in your neighborhood find you on the map. Use the Urdu toggle and green Listen speaker button on every screen.'
                },
                {
                  step: '3 — Keep 100% of Your Earnings',
                  title: 'Build Reviews & Climb the Rank',
                  desc: 'QRS takes zero cut from your hard work. Deliver on time to earn Top Rated Pro badges and win more daily clients!'
                }
              ].map((item) => (
                <div key={item.step} className="qrs-card" style={{ padding: '22px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '10px'
                    }}
                  >
                    <span className="badge badge-gold">{item.step}</span>
                    <ListenButton text={`${item.title}. ${item.desc}`} />
                  </div>
                  <h3 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--qrs-ink)', marginBottom: '6px' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)' }}>{item.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Ustad Onboarding Callout Banner */}
      <section style={{ padding: '48px 0 12px' }}>
        <div className="qrs-container">
          <div
            className="qrs-card"
            style={{
              background: '#001E00',
              color: '#ffffff',
              padding: '36px 32px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '24px'
            }}
          >
            <div style={{ maxWidth: '640px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                <span className="badge badge-green">
                  <Mic size={12} /> Voice-Friendly 60-Second Registration
                </span>
                <span className="badge badge-gold">
                  <Award size={12} /> Keep 100% of Your Labor Earnings
                </span>
              </div>
              <h2 style={{ fontSize: '26px', fontWeight: 800, marginBottom: '8px' }}>
                Are You a Skilled Ustad or Know a Hardworking Craftsman?
              </h2>
              <p style={{ color: '#c4d7c1', fontSize: '14.5px' }}>
                Join Quick Repair Solutions for free using just a mobile phone number. Tap trade
                icons, record a voice bio, set your area pin, and connect directly with nearby
                families needing repairs.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link to="/signup?role=laborer" className="btn btn-primary btn-lg">
                <CheckCircle2 size={18} />
                <span>{t('joinAsUstad')}</span>
              </Link>
              <Link
                to="/explore"
                className="btn btn-ghost btn-lg"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }}
              >
                <Star size={17} />
                <span>Browse Ustads</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
