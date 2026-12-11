import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Star,
  ShieldCheck,
  Clock,
  PhoneCall,
  Heart,
  Check
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, resolveMediaUrl } from '../api/client';
import ListenButton from '../components/ListenButton';
import ServiceCard from '../components/ServiceCard';

export default function ServiceDetailPage() {
  const { id } = useParams();
  const { user, toggleSavedItem, viewerLocation, lang, notify } = useApp();

  const [service, setService] = useState(null);
  const [moreFromUstad, setMoreFromUstad] = useState([]);
  const [activeTierIdx, setActiveTierIdx] = useState(0);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visitRequested, setVisitRequested] = useState(false);

  useEffect(() => {
    setLoading(true);
    setVisitRequested(false);
    setActiveTierIdx(0);
    setSelectedAddons([]);
    const params = new URLSearchParams({
      lat: String(viewerLocation.lat),
      lng: String(viewerLocation.lng)
    });
    apiRequest(`/api/services/${id}?${params.toString()}`)
      .then((data) => {
        setService(data.service);
        setMoreFromUstad(data.moreFromUstad || []);
      })
      .catch(() => setService(null))
      .finally(() => setLoading(false));
  }, [id, viewerLocation.lat, viewerLocation.lng]);

  if (loading) {
    return (
      <div className="qrs-container" style={{ padding: '48px 28px' }}>
        <div className="skeleton" style={{ height: '380px' }} />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="qrs-container" style={{ padding: '64px 28px', textAlign: 'center' }}>
        <div className="qrs-card" style={{ padding: '44px', maxWidth: '480px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '12px' }}>
            Service Package Not Found
          </h2>
          <Link to="/explore?tab=services" className="btn btn-dark">
            Browse all packages
          </Link>
        </div>
      </div>
    );
  }

  const lab = service.laborer || {};
  const packages = service.packages?.length
    ? service.packages
    : [
        {
          tierName: 'Visit & Fault Diagnosis',
          description: 'Doorstep inspection and direct labor estimate.',
          estimatedPricePkr: service.startingPricePkr,
          estimatedDuration: '45 mins',
          includedItems: ['On-Site Inspection', 'Direct Quote']
        }
      ];
  const currentPkg = packages[activeTierIdx] || packages[0];
  const addonsTotal = selectedAddons.reduce((sum, a) => sum + (a.estimatedPricePkr || 0), 0);
  const totalEstimatePkr = (currentPkg.estimatedPricePkr || 0) + addonsTotal;
  const isSaved = (user?.savedServices || []).some((sid) => String(sid) === String(service._id));

  const toggleAddon = (addon) => {
    setSelectedAddons((prev) =>
      prev.some((x) => x.title === addon.title)
        ? prev.filter((x) => x.title !== addon.title)
        : [...prev, addon]
    );
  };

  return (
    <div className="qrs-container">
      {/* Breadcrumb */}
      <div
        style={{
          paddingTop: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          fontSize: '13px',
          color: 'var(--ink-tertiary)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Link to="/explore?tab=services">Packages</Link>
          <span>/</span>
          <Link to={`/ustad/${lab._id}`}>{lab.fullName}</Link>
        </div>

        <button
          type="button"
          onClick={() => toggleSavedItem('service', service._id)}
          className="btn btn-secondary btn-sm"
        >
          <Heart
            size={14}
            color={isSaved ? 'var(--accent)' : 'currentColor'}
            fill={isSaved ? 'var(--accent)' : 'none'}
          />
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      <div className="profile-layout">
        {/* Main Editorial Content */}
        <div>
          <div className="eyebrow" style={{ marginBottom: '10px' }}>
            <MapPin size={13} color="var(--accent)" />
            <span>
              {service.area}, {service.city}
              {typeof service.distanceKm === 'number' && ` · ${service.distanceKm} km away`}
            </span>
          </div>

          <h1 style={{ fontSize: '28px', fontWeight: 700, lineHeight: 1.22, marginBottom: '20px' }}>
            {lang === 'ur' && service.titleUr ? service.titleUr : service.title}
          </h1>

          {/* Craftsman Strip */}
          <Link
            to={`/ustad/${lab._id}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              padding: '14px 0',
              borderTop: '1px solid var(--border-hairline)',
              borderBottom: '1px solid var(--border-hairline)',
              marginBottom: '24px'
            }}
          >
            <img
              src={resolveMediaUrl(lab.avatarUrl)}
              alt={lab.fullName}
              width="48"
              height="48"
              style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '15px' }}>
                <span>{lab.fullName}</span>
                {lab.verification?.isIdentityVerified && (
                  <CheckCircle2 size={15} color="var(--accent)" />
                )}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--ink-tertiary)' }}>
                {lab.profession} · {lab.credibility?.score ?? 74}% credibility ·{' '}
                <Star size={12} fill="var(--ink-primary)" color="var(--ink-primary)" style={{ display: 'inline' }} />{' '}
                {(lab.credibility?.averageRating || service.averageRating || 4.8).toFixed(1)}
              </div>
            </div>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-primary)' }}>
              View profile →
            </span>
          </Link>

          {/* Photography */}
          {service.galleryUrls?.[0] && (
            <div
              style={{
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                marginBottom: '28px',
                border: '1px solid var(--border-hairline)'
              }}
            >
              <img
                src={resolveMediaUrl(service.galleryUrls[0])}
                alt={service.title}
                width="780"
                height="420"
                style={{ width: '100%', maxHeight: '380px', objectFit: 'cover' }}
              />
            </div>
          )}

          {/* Description */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px'
            }}
          >
            <h2 style={{ fontSize: '19px', fontWeight: 700 }}>Scope & Workmanship</h2>
            <ListenButton text={`${service.title}. ${service.description}`} />
          </div>

          <p style={{ whiteSpace: 'pre-line', fontSize: '15px', lineHeight: 1.72, color: 'var(--ink-secondary)' }}>
            {lang === 'ur' && service.descriptionUr ? service.descriptionUr : service.description}
          </p>

          {service.subSkills?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '20px' }}>
              {service.subSkills.map((s) => (
                <span key={s} className="tag-quiet">
                  {s}
                </span>
              ))}
            </div>
          )}

          {/* FAQs */}
          {service.faqs?.length > 0 && (
            <section className="profile-section" style={{ marginTop: '32px' }}>
              <h2 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '16px' }}>
                Frequently asked questions
              </h2>
              <div style={{ display: 'grid', gap: '16px' }}>
                {service.faqs.map((f, i) => (
                  <div key={i}>
                    <strong style={{ display: 'block', fontSize: '15px', marginBottom: '4px' }}>
                      {f.question}
                    </strong>
                    <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', lineHeight: 1.6 }}>
                      {f.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {moreFromUstad.length > 0 && (
            <section className="profile-section">
              <h3 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '18px' }}>
                More packages by {lab.fullName}
              </h3>
              <div className="grid-2">
                {moreFromUstad.map((m) => (
                  <ServiceCard key={m._id} service={{ ...m, laborer: lab }} />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right 3-Tier Scope Selector Panel */}
        <aside className="profile-hire-panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${packages.length}, 1fr)`,
              borderBottom: '1px solid var(--border-hairline)',
              background: 'var(--bg-stone)'
            }}
          >
            {packages.map((pkg, idx) => (
              <button
                key={pkg.tierName}
                type="button"
                onClick={() => setActiveTierIdx(idx)}
                style={{
                  padding: '14px 8px',
                  borderBottom:
                    activeTierIdx === idx
                      ? '2px solid var(--ink-primary)'
                      : '2px solid transparent',
                  background: activeTierIdx === idx ? '#ffffff' : 'transparent',
                  fontWeight: 600,
                  fontSize: '13px',
                  color: activeTierIdx === idx ? 'var(--ink-primary)' : 'var(--ink-tertiary)'
                }}
              >
                {idx === 0 ? 'Visit' : idx === 1 ? 'Standard' : 'Complete'}
              </button>
            ))}
          </div>

          <div style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px', marginBottom: '8px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700 }}>
                {lang === 'ur' && currentPkg.tierNameUr ? currentPkg.tierNameUr : currentPkg.tierName}
              </h3>
              <span style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '24px', fontWeight: 700 }}>
                PKR {totalEstimatePkr}
              </span>
            </div>

            <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)', lineHeight: 1.55, marginBottom: '14px' }}>
              {currentPkg.description}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 500, color: 'var(--ink-secondary)', marginBottom: '14px' }}>
              <Clock size={14} />
              <span>Est. duration: {currentPkg.estimatedDuration || '1 – 2 hours'}</span>
            </div>

            {currentPkg.includedItems?.length > 0 && (
              <ul style={{ listStyle: 'none', display: 'grid', gap: '7px', marginBottom: '18px', fontSize: '13.5px', color: 'var(--ink-secondary)' }}>
                {currentPkg.includedItems.map((it) => (
                  <li key={it} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Check size={14} color="var(--accent)" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            )}

            {service.addons?.length > 0 && (
              <div style={{ marginBottom: '18px', paddingTop: '14px', borderTop: '1px solid var(--border-hairline)' }}>
                <div className="eyebrow" style={{ marginBottom: '10px' }}>
                  Optional Add-ons
                </div>
                <div style={{ display: 'grid', gap: '8px' }}>
                  {service.addons.map((addon) => {
                    const checked = selectedAddons.some((a) => a.title === addon.title);
                    return (
                      <label
                        key={addon.title}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '13px',
                          cursor: 'pointer'
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAddon(addon)}
                            style={{ accentColor: 'var(--ink-primary)' }}
                          />
                          <span>{addon.title}</span>
                        </span>
                        <span style={{ fontWeight: 600 }}>+PKR {addon.estimatedPricePkr}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {visitRequested ? (
              <div
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-stone)',
                  border: '1px solid var(--ink-primary)',
                  marginBottom: '10px',
                  fontSize: '13.5px'
                }}
              >
                <strong>Ready to connect:</strong> Dial <strong>{lab.phoneNumber}</strong> to
                confirm your <strong>{currentPkg.tierName}</strong> slot (Est. PKR{' '}
                {totalEstimatePkr} direct).
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setVisitRequested(true);
                  notify(`Selected ${currentPkg.tierName} (PKR ${totalEstimatePkr} direct).`);
                }}
                className="btn btn-primary btn-lg"
                style={{ width: '100%', marginBottom: '10px' }}
              >
                Select scope & connect
              </button>
            )}

            <a
              href={`tel:${lab.phoneNumber}`}
              className="btn btn-secondary btn-lg"
              style={{ width: '100%', marginBottom: '16px' }}
            >
              <PhoneCall size={15} />
              <span>Call {lab.phoneNumber}</span>
            </a>

            <div className="direct-settlement-box">
              <ShieldCheck size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ color: 'var(--ink-primary)' }}>No online checkout.</strong> Settle
                directly with the Ustad after work completion.
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
