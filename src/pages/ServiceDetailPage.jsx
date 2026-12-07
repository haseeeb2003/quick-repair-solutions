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
  Zap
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
      <div className="qrs-container" style={{ padding: '32px 20px' }}>
        <div className="skeleton" style={{ height: '360px' }} />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="qrs-container" style={{ padding: '48px 20px', textAlign: 'center' }}>
        <div className="qrs-card" style={{ padding: '36px', maxWidth: '480px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            Service Package Not Found
          </h2>
          <Link to="/explore?tab=services" className="btn btn-primary">
            Browse All Services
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
    <div className="qrs-container" style={{ padding: '28px 20px 48px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: '24px',
          alignItems: 'start'
        }}
      >
        {/* Left Details Column */}
        <div style={{ gridColumn: 'span 2', minWidth: 0 }} className="service-main-col">
          <div className="qrs-card" style={{ padding: '26px', marginBottom: '22px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              {service.emergencySameDay && (
                <span className="badge badge-green">
                  <Zap size={12} /> Same-Day Arrival Available
                </span>
              )}
              <span className="badge badge-neutral">
                <MapPin size={12} /> {service.area}, {service.city}
                {typeof service.distanceKm === 'number' && ` • ${service.distanceKm} km away`}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
                marginBottom: '14px'
              }}
            >
              <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                {lang === 'ur' && service.titleUr ? service.titleUr : service.title}
              </h1>

              <button
                type="button"
                onClick={() => toggleSavedItem('service', service._id)}
                className="btn btn-ghost btn-sm"
              >
                <Heart
                  size={15}
                  color={isSaved ? 'var(--qrs-green)' : 'currentColor'}
                  fill={isSaved ? 'var(--qrs-green)' : 'none'}
                />
              </button>
            </div>

            {/* Ustad Banner */}
            <Link
              to={`/ustad/${lab._id}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'var(--qrs-bg)',
                border: '1px solid var(--qrs-border-light)',
                marginBottom: '18px'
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                  <span>{lab.fullName}</span>
                  {lab.verification?.isIdentityVerified && (
                    <CheckCircle2 size={15} color="var(--qrs-green)" />
                  )}
                </div>
                <div style={{ fontSize: '12.8px', color: 'var(--qrs-muted)' }}>
                  {lab.profession} • {lab.credibility?.score ?? 74}% Credibility •{' '}
                  <Star size={12} color="#F59E0B" fill="#F59E0B" style={{ display: 'inline' }} />{' '}
                  {(lab.credibility?.averageRating || service.averageRating || 4.8).toFixed(1)}
                </div>
              </div>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--qrs-green)' }}>
                View Profile →
              </span>
            </Link>

            {/* Hero Gallery Image */}
            {service.galleryUrls?.[0] && (
              <img
                src={resolveMediaUrl(service.galleryUrls[0])}
                alt={service.title}
                width="760"
                height="360"
                style={{
                  width: '100%',
                  maxHeight: '340px',
                  objectFit: 'cover',
                  borderRadius: '12px',
                  marginBottom: '18px'
                }}
              />
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px'
              }}
            >
              <h2 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--qrs-ink)' }}>
                Scope of Work & Details
              </h2>
              <ListenButton text={`${service.title}. ${service.description}`} />
            </div>

            <p style={{ whiteSpace: 'pre-line', fontSize: '14.5px', lineHeight: 1.7 }}>
              {lang === 'ur' && service.descriptionUr ? service.descriptionUr : service.description}
            </p>

            {service.subSkills?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginTop: '16px' }}>
                {service.subSkills.map((s) => (
                  <span key={s} className="skill-chip">
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* FAQs */}
          {service.faqs?.length > 0 && (
            <div className="qrs-card" style={{ padding: '24px', marginBottom: '22px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>
                Common Questions
              </h2>
              <div style={{ display: 'grid', gap: '12px' }}>
                {service.faqs.map((f, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      background: 'var(--qrs-bg)'
                    }}
                  >
                    <strong style={{ display: 'block', marginBottom: '4px', color: 'var(--qrs-ink)' }}>
                      {f.question}
                    </strong>
                    <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)' }}>{f.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {moreFromUstad.length > 0 && (
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '12px' }}>
                More Services by {lab.fullName}
              </h3>
              <div className="grid-2">
                {moreFromUstad.map((m) => (
                  <ServiceCard key={m._id} service={{ ...m, laborer: lab }} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right 3-Tier Package & Direct-Settlement Card */}
        <aside className="qrs-card" style={{ overflow: 'hidden' }}>
          {/* Tier Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${packages.length}, 1fr)`,
              borderBottom: '1px solid var(--qrs-border-light)',
              background: 'var(--qrs-bg)'
            }}
          >
            {packages.map((pkg, idx) => (
              <button
                key={pkg.tierName}
                type="button"
                onClick={() => setActiveTierIdx(idx)}
                style={{
                  padding: '12px 8px',
                  border: 'none',
                  borderBottom:
                    activeTierIdx === idx ? '3px solid var(--qrs-green)' : '3px solid transparent',
                  background: activeTierIdx === idx ? '#ffffff' : 'transparent',
                  fontWeight: 700,
                  fontSize: '12.5px',
                  color: activeTierIdx === idx ? 'var(--qrs-green)' : 'var(--qrs-muted)'
                }}
              >
                {idx === 0 ? 'Visit' : idx === 1 ? 'Standard' : 'Complete'}
              </button>
            ))}
          </div>

          <div style={{ padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <h3 style={{ fontSize: '16.5px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                {lang === 'ur' && currentPkg.tierNameUr ? currentPkg.tierNameUr : currentPkg.tierName}
              </h3>
              <span style={{ fontSize: '22px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                PKR {totalEstimatePkr}
              </span>
            </div>

            <p style={{ fontSize: '13.5px', color: 'var(--qrs-muted)', margin: '8px 0 12px' }}>
              {currentPkg.description}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
              <Clock size={14} color="var(--qrs-green)" />
              <span>Typical Time: {currentPkg.estimatedDuration || '1 - 2 hours'}</span>
            </div>

            {currentPkg.includedItems?.length > 0 && (
              <ul style={{ listStyle: 'none', display: 'grid', gap: '6px', marginBottom: '16px', fontSize: '13.2px' }}>
                {currentPkg.includedItems.map((it) => (
                  <li key={it} style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <CheckCircle2 size={14} color="var(--qrs-green)" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* Optional Add-ons */}
            {service.addons?.length > 0 && (
              <div style={{ marginBottom: '16px', paddingTop: '12px', borderTop: '1px solid var(--qrs-border-light)' }}>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--qrs-muted)', marginBottom: '8px' }}>
                  OPTIONAL ADD-ONS (ESTIMATE)
                </div>
                <div style={{ display: 'grid', gap: '7px' }}>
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
                        <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAddon(addon)}
                          />
                          <span>{addon.title}</span>
                        </span>
                        <strong>+PKR {addon.estimatedPricePkr}</strong>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="direct-settlement-box" style={{ marginBottom: '16px' }}>
              <ShieldCheck size={18} color="var(--qrs-green)" style={{ flexShrink: 0 }} />
              <div>
                <strong>Zero Online Checkout:</strong> You pay Rs. 0 on QRS. Settle labor directly
                with {lab.fullName?.split(' ')[0] || 'Ustad'} on-site after work!
              </div>
            </div>

            {visitRequested ? (
              <div
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  background: 'var(--qrs-green-soft)',
                  border: '1px solid var(--qrs-green)',
                  marginBottom: '10px',
                  fontSize: '13.5px'
                }}
              >
                <strong>Direct Contact Ready!</strong> Call{' '}
                <strong>{lab.phoneNumber}</strong> to confirm your{' '}
                <strong>{currentPkg.tierName}</strong> time slot (Est. PKR {totalEstimatePkr}).
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setVisitRequested(true);
                  notify(`Selected ${currentPkg.tierName} (Est. PKR ${totalEstimatePkr} direct).`);
                }}
                className="btn btn-primary"
                style={{ width: '100%', marginBottom: '10px' }}
              >
                Select Scope & Connect Free
              </button>
            )}

            <a
              href={`tel:${lab.phoneNumber}`}
              className="btn btn-outline"
              style={{ width: '100%' }}
            >
              <PhoneCall size={16} />
              <span>Call Ustad ({lab.phoneNumber})</span>
            </a>
          </div>
        </aside>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .service-main-col {
            grid-column: span 1 !important;
          }
        }
      `}</style>
    </div>
  );
}
