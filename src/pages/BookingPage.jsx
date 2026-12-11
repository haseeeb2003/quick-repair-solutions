import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Navigation,
  Clock,
  ShieldCheck,
  Calendar,
  Zap,
  MessageSquare,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useRealtime } from '../context/RealtimeContext';
import { apiRequest, resolveMediaUrl } from '../api/client';
import ListenButton from '../components/ListenButton';
import VoiceRecorder from '../components/VoiceRecorder';
import ProximityMap from '../components/ProximityMap';

const TIME_WINDOWS = [
  {
    id: 'Morning (9 AM – 12 PM)',
    title: 'Morning',
    hours: '9:00 AM – 12:00 PM'
  },
  {
    id: 'Afternoon (12 PM – 4 PM)',
    title: 'Afternoon',
    hours: '12:00 PM – 4:00 PM'
  },
  {
    id: 'Evening (4 PM – 8 PM)',
    title: 'Evening',
    hours: '4:00 PM – 8:00 PM'
  }
];

function addDaysIso(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatReadableDate(isoStr) {
  if (!isoStr) return '';
  const parts = isoStr.split('-').map(Number);
  if (parts.length !== 3) return isoStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

export default function BookingPage() {
  const { providerId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, locations, viewerLocation, lang, notify } = useApp();
  const { openConversationWith } = useRealtime();

  const preselectedServiceId = searchParams.get('service') || '';
  const preselectedTierIndex = Number(searchParams.get('tier') || 0);

  const [provider, setProvider] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedServiceId, setSelectedServiceId] = useState(preselectedServiceId);
  const [selectedTierIdx, setSelectedTierIdx] = useState(
    Number.isNaN(preselectedTierIndex) ? 0 : preselectedTierIndex
  );
  const [problemNote, setProblemNote] = useState('');
  const [problemVoiceUrl, setProblemVoiceUrl] = useState('');

  const todayIso = useMemo(() => addDaysIso(0), []);
  const tomorrowIso = useMemo(() => addDaysIso(1), []);
  const dayAfterIso = useMemo(() => addDaysIso(2), []);

  const [urgency, setUrgency] = useState('scheduled');
  const [scheduledDate, setScheduledDate] = useState(todayIso);
  const [timeSlot, setTimeSlot] = useState(TIME_WINDOWS[0].id);
  const [busySlots, setBusySlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const initialCoords = user?.location?.coordinates || [
    viewerLocation.lng || 67.0924,
    viewerLocation.lat || 24.9207
  ];

  const [city, setCity] = useState(user?.city || viewerLocation.city || 'Karachi');
  const [area, setArea] = useState(user?.area || viewerLocation.area || 'Gulshan-e-Iqbal');
  const [addressLine, setAddressLine] = useState(user?.addressLine || '');
  const [landmark, setLandmark] = useState('');
  const [lat, setLat] = useState(initialCoords[1]);
  const [lng, setLng] = useState(initialCoords[0]);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Load provider & services
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    const params = new URLSearchParams({
      lat: String(viewerLocation.lat),
      lng: String(viewerLocation.lng)
    });
    apiRequest(`/api/providers/${providerId}?${params.toString()}`)
      .then((res) => {
        if (cancelled) return;
        const p = res.provider || res.ustad;
        const srvList = res.services || [];
        setProvider(p);
        setServices(srvList);

        if (srvList.length > 0) {
          const matched = srvList.find((s) => String(s._id) === String(preselectedServiceId));
          const chosenService = matched || srvList[0];
          setSelectedServiceId(String(chosenService._id));
          const maxTier = (chosenService.packages?.length || 1) - 1;
          setSelectedTierIdx(Math.min(Math.max(0, preselectedTierIndex), maxTier));
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || 'Could not load service provider details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [providerId, viewerLocation.lat, viewerLocation.lng]);

  // Live-check busy slots for selected date
  useEffect(() => {
    if (!providerId || !scheduledDate) return;
    let cancelled = false;
    setLoadingSlots(true);
    apiRequest(
      `/api/bookings/busy-slots/${providerId}?date=${encodeURIComponent(scheduledDate)}`
    )
      .then((res) => {
        if (cancelled) return;
        const occupied = res.busySlots || [];
        setBusySlots(occupied);
        if (occupied.includes(timeSlot)) {
          const firstFree = TIME_WINDOWS.find((w) => !occupied.includes(w.id));
          if (firstFree) setTimeSlot(firstFree.id);
        }
      })
      .catch(() => {
        if (!cancelled) setBusySlots([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [providerId, scheduledDate]);

  const activeService = useMemo(() => {
    if (!services.length) return null;
    return services.find((s) => String(s._id) === String(selectedServiceId)) || services[0];
  }, [services, selectedServiceId]);

  const scopePackages = useMemo(() => {
    if (activeService?.packages?.length > 0) {
      return activeService.packages;
    }
    const baseFee = provider?.startingVisitFeePkr || 500;
    return [
      {
        tierName: 'Visit & Fault Diagnosis',
        description: 'On-site arrival, complete fault inspection, and direct labor quote.',
        estimatedPricePkr: baseFee,
        estimatedDuration: '30 – 60 mins'
      },
      {
        tierName: 'Standard Repair Job',
        description: 'Complete standard repair work with professional tools and testing.',
        estimatedPricePkr: baseFee * 3,
        estimatedDuration: '1.5 – 3 hours'
      },
      {
        tierName: 'Full Installation / Major Work',
        description: 'Comprehensive multi-point fitting, installation, or full-day overhaul.',
        estimatedPricePkr: baseFee * 7,
        estimatedDuration: '4 – 7 hours'
      }
    ];
  }, [activeService, provider]);

  const selectedTier = scopePackages[selectedTierIdx] || scopePackages[0];

  const cityObj = useMemo(
    () => locations.find((c) => c.city === city) || locations[0] || null,
    [locations, city]
  );

  const handleCityChange = (nextCity) => {
    setCity(nextCity);
    const found = locations.find((c) => c.city === nextCity);
    const firstArea = found?.areas?.[0];
    if (firstArea) {
      setArea(firstArea.name);
      setLng(firstArea.coords[0]);
      setLat(firstArea.coords[1]);
    }
  };

  const handleAreaChange = (nextArea) => {
    setArea(nextArea);
    const foundArea = cityObj?.areas?.find((a) => a.name === nextArea);
    if (foundArea) {
      setLng(foundArea.coords[0]);
      setLat(foundArea.coords[1]);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      notify('Browser GPS is not supported on this device. Select your neighborhood below.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Math.round(pos.coords.latitude * 10000) / 10000);
        setLng(Math.round(pos.coords.longitude * 10000) / 10000);
        notify('Exact GPS pin updated on your service map.');
      },
      () => {
        notify('GPS permission declined — adjust your neighborhood or click on the map.', 'error');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const isOwnProfile =
    user && provider && String(user._id) === String(provider._id);

  const allSlotsReserved =
    urgency === 'scheduled' &&
    TIME_WINDOWS.every((w) => busySlots.includes(w.id));

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!addressLine.trim()) {
      setSubmitError('Please enter your house, apartment, or street address in Section 03.');
      return;
    }
    if (urgency === 'scheduled' && busySlots.includes(timeSlot)) {
      setSubmitError('That time window is already reserved. Please pick an available time window.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiRequest('/api/bookings', {
        method: 'POST',
        body: {
          providerId: provider._id,
          serviceId: activeService?._id || undefined,
          packageName: selectedTier.tierName,
          estimatedRatePkr: selectedTier.estimatedPricePkr,
          urgency,
          scheduledDate: urgency === 'urgent_today' ? todayIso : scheduledDate,
          timeSlot: urgency === 'urgent_today' ? 'Urgent · ASAP Today' : timeSlot,
          city,
          area,
          addressLine: addressLine.trim(),
          landmark: landmark.trim(),
          coordinates: [lng, lat],
          problemNote: problemNote.trim(),
          problemVoiceUrl
        }
      });

      const created = res.booking;
      notify(`Booking #${created.bookingCode} confirmed with ${provider.fullName}!`);
      navigate(`/dashboard?highlight=${created._id}`);
    } catch (err) {
      setSubmitError(err.message || 'Could not confirm booking. Please review your details.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="qrs-container" style={{ padding: '48px 28px' }}>
        <div className="skeleton" style={{ height: '420px' }} />
      </div>
    );
  }

  if (loadError || !provider) {
    return (
      <div className="qrs-container" style={{ padding: '64px 28px', textAlign: 'center' }}>
        <div className="qrs-card" style={{ padding: '44px', maxWidth: '480px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '21px', fontWeight: 700, marginBottom: '8px' }}>
            Service Provider Not Found
          </h1>
          <p style={{ color: 'var(--ink-tertiary)', marginBottom: '20px', fontSize: '14px' }}>
            {loadError}
          </p>
          <Link to="/explore" className="btn btn-dark">
            Browse service providers
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="qrs-container">
      {/* Subtle Top Breadcrumb & Audio Guide */}
      <div
        style={{
          paddingTop: '26px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            color: 'var(--ink-tertiary)'
          }}
        >
          <Link
            to={`/provider/${provider._id}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              color: 'var(--ink-secondary)',
              fontWeight: 500
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to {provider.fullName}</span>
          </Link>
          <span>/</span>
          <span style={{ color: 'var(--ink-primary)', fontWeight: 600 }}>Book Service</span>
        </div>

        <ListenButton text="Simple three step booking. First, choose the service scope and optionally describe your issue by text or a twenty second voice note. Second, pick Urgent Today or choose a date and time window. Third, enter your house address and tap Confirm Booking. There is no online payment and your personal phone number stays private." />
      </div>

      <div style={{ marginTop: '18px' }}>
        <div className="eyebrow" style={{ marginBottom: '6px' }}>
          Doorstep Appointment · Zero Platform Fee
        </div>
        <h1 style={{ fontSize: 'clamp(1.65rem, 2.6vw, 2.15rem)', fontWeight: 700 }}>
          Book {provider.fullName}
        </h1>
      </div>

      <form onSubmit={handleConfirmBooking} className="booking-layout">
        {/* Left Main Spacious Form Column */}
        <div>
          {submitError && (
            <div
              role="alert"
              style={{
                padding: '14px 18px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
                fontSize: '14px',
                fontWeight: 500,
                marginBottom: '20px'
              }}
            >
              {submitError}
            </div>
          )}

          {/* SECTION 01: SERVICE SCOPE & OPTIONAL NOTE */}
          <section className="booking-step-card">
            <div className="booking-step-head">
              <div>
                <div className="booking-step-num">Section 01</div>
                <h2 style={{ fontSize: '20px', fontWeight: 700 }}>
                  What service do you need?
                </h2>
              </div>
              <ListenButton text="Section 1. Select Visit and Fault Diagnosis, Standard Repair, or Full Installation. You may optionally describe the fault or record a short voice note." />
            </div>

            {services.length > 1 && (
              <div style={{ marginBottom: '18px' }}>
                <label className="form-label">Service package</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {services.map((srv) => {
                    const active = String(srv._id) === String(activeService?._id);
                    return (
                      <button
                        key={srv._id}
                        type="button"
                        onClick={() => {
                          setSelectedServiceId(String(srv._id));
                          setSelectedTierIdx(0);
                        }}
                        className={`filter-chip-toggle ${active ? 'active' : ''}`}
                      >
                        {lang === 'ur' && srv.titleUr ? srv.titleUr : srv.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="scope-radio-list" role="radiogroup" aria-label="Service scope options">
              {scopePackages.map((pkg, idx) => {
                const isSelected = selectedTierIdx === idx;
                return (
                  <button
                    key={pkg.tierName}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedTierIdx(idx)}
                    className={`scope-radio-card ${isSelected ? 'selected' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: 1 }}>
                      <span className="scope-radio-dot" />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '15.5px', color: 'var(--ink-primary)' }}>
                          {lang === 'ur' && pkg.tierNameUr ? pkg.tierNameUr : pkg.tierName}
                        </div>
                        <p style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', marginTop: '3px', lineHeight: 1.5 }}>
                          {pkg.description}
                        </p>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            marginTop: '8px',
                            fontSize: '12.5px',
                            color: 'var(--ink-tertiary)'
                          }}
                        >
                          <Clock size={13} />
                          <span>Typical duration: {pkg.estimatedDuration || '1 – 2 hours'}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div
                        style={{
                          fontFamily: 'Plus Jakarta Sans, sans-serif',
                          fontSize: '17px',
                          fontWeight: 700,
                          color: 'var(--ink-primary)'
                        }}
                      >
                        PKR {pkg.estimatedPricePkr}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--ink-tertiary)' }}>
                        direct estimate
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div style={{ marginTop: '24px', display: 'grid', gap: '16px' }}>
              <div>
                <label className="form-label" htmlFor="booking-problem-note">
                  Briefly describe the issue (optional)
                </label>
                <textarea
                  id="booking-problem-note"
                  className="form-textarea"
                  style={{ minHeight: '88px' }}
                  value={problemNote}
                  onChange={(e) => setProblemNote(e.target.value)}
                  placeholder="Example: Kitchen breaker trips when microwave or AC starts, need panel inspection."
                />
              </div>

              <div>
                <label className="form-label">
                  Or record a 20-second voice note instead of typing (optional)
                </label>
                <VoiceRecorder
                  valueUrl={problemVoiceUrl}
                  onUploaded={setProblemVoiceUrl}
                  maxSeconds={20}
                  helperText="Speak naturally in Urdu or English so the service provider brings the right tools."
                />
              </div>
            </div>
          </section>

          {/* SECTION 02: ARRIVAL TIMING & LIVE SLOT CHECK */}
          <section className="booking-step-card">
            <div className="booking-step-head">
              <div>
                <div className="booking-step-num">Section 02</div>
                <h2 style={{ fontSize: '20px', fontWeight: 700 }}>
                  When should the service provider arrive?
                </h2>
              </div>
              <ListenButton text="Section 2. Choose Urgent Today for immediate arrival, or pick a date and a Morning, Afternoon, or Evening time window." />
            </div>

            <div className="timing-grid" style={{ marginBottom: urgency === 'scheduled' ? '24px' : 0 }}>
              <button
                type="button"
                onClick={() => setUrgency('urgent_today')}
                className={`timing-option-card ${urgency === 'urgent_today' ? 'selected' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '15px', color: 'var(--ink-primary)' }}>
                  <Zap size={16} color={urgency === 'urgent_today' ? 'var(--accent)' : 'var(--ink-secondary)'} />
                  <span>Urgent · Today (ASAP)</span>
                </div>
                <span style={{ fontSize: '13px', color: 'var(--ink-tertiary)' }}>
                  Fastest same-day dispatch as soon as available
                </span>
              </button>

              <button
                type="button"
                onClick={() => setUrgency('scheduled')}
                className={`timing-option-card ${urgency === 'scheduled' ? 'selected' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '15px', color: 'var(--ink-primary)' }}>
                  <Calendar size={16} color={urgency === 'scheduled' ? 'var(--accent)' : 'var(--ink-secondary)'} />
                  <span>Schedule a Day & Time Window</span>
                </div>
                <span style={{ fontSize: '13px', color: 'var(--ink-tertiary)' }}>
                  Pick a convenient day and arrival window
                </span>
              </button>
            </div>

            {urgency === 'scheduled' && (
              <div style={{ display: 'grid', gap: '20px' }}>
                <div>
                  <label className="form-label">Select day</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
                    {[
                      { label: 'Today', sub: formatReadableDate(todayIso), iso: todayIso },
                      { label: 'Tomorrow', sub: formatReadableDate(tomorrowIso), iso: tomorrowIso },
                      { label: 'Day After', sub: formatReadableDate(dayAfterIso), iso: dayAfterIso }
                    ].map((d) => {
                      const active = scheduledDate === d.iso;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => setScheduledDate(d.iso)}
                          className={`filter-chip-toggle ${active ? 'active' : ''}`}
                          style={{ height: '42px', padding: '0 16px' }}
                        >
                          <span>{d.label}</span>
                          <span style={{ opacity: 0.72, fontSize: '12px' }}>· {d.sub.split(',')[0]}</span>
                        </button>
                      );
                    })}

                    <input
                      type="date"
                      min={todayIso}
                      aria-label="Pick another date"
                      value={scheduledDate}
                      onChange={(e) => e.target.value && setScheduledDate(e.target.value)}
                      className="form-input"
                      style={{ width: 'auto', height: '42px', padding: '0 14px', fontSize: '13.5px' }}
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>
                      Select arrival window ({formatReadableDate(scheduledDate)})
                    </label>
                    {loadingSlots && (
                      <span style={{ fontSize: '12px', color: 'var(--ink-tertiary)' }}>
                        Checking schedule...
                      </span>
                    )}
                  </div>

                  <div className="slot-grid">
                    {TIME_WINDOWS.map((win) => {
                      const isReserved = busySlots.includes(win.id);
                      const isSelected = !isReserved && timeSlot === win.id;
                      return (
                        <button
                          key={win.id}
                          type="button"
                          disabled={isReserved}
                          onClick={() => setTimeSlot(win.id)}
                          className={`slot-card ${isSelected ? 'selected' : ''} ${
                            isReserved ? 'reserved' : ''
                          }`}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                            <strong style={{ fontSize: '14.5px', color: isReserved ? 'var(--ink-faint)' : 'var(--ink-primary)' }}>
                              {win.title}
                            </strong>
                            {isReserved && (
                              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ink-tertiary)' }}>
                                Reserved
                              </span>
                            )}
                          </div>
                          <span style={{ fontSize: '12.8px', color: isReserved ? 'var(--ink-faint)' : 'var(--ink-tertiary)' }}>
                            {win.hours}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {allSlotsReserved && (
                    <p style={{ fontSize: '13px', color: 'var(--danger)', marginTop: '10px' }}>
                      All scheduled windows are reserved on this date. Please choose Tomorrow or another date above.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* SECTION 03: SERVICE ADDRESS & MAP PIN */}
          <section className="booking-step-card" style={{ marginBottom: 0 }}>
            <div className="booking-step-head">
              <div>
                <div className="booking-step-num">Section 03</div>
                <h2 style={{ fontSize: '20px', fontWeight: 700 }}>
                  Where is the service address?
                </h2>
              </div>
              <button
                type="button"
                onClick={handleUseCurrentGps}
                className="btn btn-secondary btn-sm"
              >
                <Navigation size={14} color="var(--accent)" />
                <span>Use Current GPS</span>
              </button>
            </div>

            <div style={{ display: 'grid', gap: '18px' }}>
              <div className="grid-2">
                <div>
                  <label className="form-label" htmlFor="booking-city">
                    City
                  </label>
                  <select
                    id="booking-city"
                    className="form-select"
                    value={city}
                    onChange={(e) => handleCityChange(e.target.value)}
                  >
                    {locations.map((loc) => (
                      <option key={loc.city} value={loc.city}>
                        {loc.city}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label" htmlFor="booking-area">
                    Neighborhood
                  </label>
                  <select
                    id="booking-area"
                    className="form-select"
                    value={area}
                    onChange={(e) => handleAreaChange(e.target.value)}
                  >
                    {(cityObj?.areas || []).map((a) => (
                      <option key={a.name} value={a.name}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label" htmlFor="booking-address">
                  House / Apartment & Street Address *
                </label>
                <input
                  id="booking-address"
                  type="text"
                  required
                  className="form-input"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="House B-42, Street 4, Block 13-D"
                />
              </div>

              <div>
                <label className="form-label" htmlFor="booking-landmark">
                  Nearby Landmark (optional)
                </label>
                <input
                  id="booking-landmark"
                  type="text"
                  className="form-input"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near neighborhood mosque, park, or main commercial lane"
                />
              </div>

              <div>
                <div style={{ fontSize: '12.5px', fontWeight: 500, color: 'var(--ink-tertiary)', marginBottom: '8px' }}>
                  Exact doorstep pin (shared privately inside your confirmed booking)
                </div>
                <ProximityMap
                  centerLat={lat}
                  centerLng={lng}
                  height="180px"
                  selectable
                  onSelectCoords={({ lat: nextLat, lng: nextLng }) => {
                    setLat(nextLat);
                    setLng(nextLng);
                  }}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right / Bottom Sticky Summary Panel */}
        <aside className="booking-summary-panel">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              paddingBottom: '18px',
              marginBottom: '18px',
              borderBottom: '1px solid var(--border-hairline)'
            }}
          >
            <img
              src={resolveMediaUrl(provider.avatarUrl)}
              alt={provider.fullName}
              width="54"
              height="54"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/brand/default-avatar.svg';
              }}
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '50%',
                objectFit: 'cover',
                background: 'var(--bg-muted)',
                flexShrink: 0
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, fontSize: '16px' }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {provider.fullName}
                </span>
                {provider.verification?.isIdentityVerified && (
                  <CheckCircle2 size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
                )}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                {provider.profession}
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--ink-tertiary)', marginTop: '3px' }}>
                <MapPin size={12} color="var(--accent)" />
                <span>{provider.area}, {provider.city}</span>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gap: '12px',
              fontSize: '13.5px',
              paddingBottom: '18px',
              marginBottom: '18px',
              borderBottom: '1px solid var(--border-hairline)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
              <span style={{ color: 'var(--ink-tertiary)' }}>Selected scope</span>
              <strong style={{ color: 'var(--ink-primary)', textAlign: 'right' }}>
                {selectedTier.tierName}
              </strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
              <span style={{ color: 'var(--ink-tertiary)' }}>Arrival timing</span>
              <strong style={{ color: 'var(--ink-primary)', textAlign: 'right' }}>
                {urgency === 'urgent_today'
                  ? 'Urgent · Today (ASAP)'
                  : `${formatReadableDate(scheduledDate)} · ${timeSlot.split(' (')[0]}`}
              </strong>
            </div>

            {urgency === 'scheduled' && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <span style={{ color: 'var(--ink-tertiary)' }}>Time window</span>
                <span style={{ color: 'var(--ink-secondary)', textAlign: 'right' }}>
                  {TIME_WINDOWS.find((w) => w.id === timeSlot)?.hours || timeSlot}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
              <span style={{ color: 'var(--ink-tertiary)' }}>Neighborhood</span>
              <span style={{ color: 'var(--ink-secondary)', textAlign: 'right' }}>
                {area}, {city}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
              <span style={{ color: 'var(--ink-tertiary)' }}>Platform commission</span>
              <strong style={{ color: 'var(--accent)' }}>Rs. 0 (Free)</strong>
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--ink-primary)' }}>
                Estimated direct rate
              </span>
              <span style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '26px', fontWeight: 700, color: 'var(--ink-primary)' }}>
                PKR {selectedTier.estimatedPricePkr}
              </span>
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)' }}>
              Direct on-site settlement with service provider after work
            </div>
          </div>

          {isOwnProfile ? (
            <div
              style={{
                padding: '13px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-stone)',
                border: '1px solid var(--border-subtle)',
                fontSize: '13px',
                color: 'var(--ink-secondary)',
                marginBottom: '16px'
              }}
            >
              You are viewing your own Service Provider booking page. Switch to a Homeowner account to place a booking.
            </div>
          ) : (
            <button
              type="submit"
              disabled={submitting || allSlotsReserved}
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginBottom: '10px' }}
            >
              <span>{submitting ? 'Confirming booking...' : 'Confirm Booking'}</span>
              {!submitting && <ArrowRight size={16} />}
            </button>
          )}

          {!isOwnProfile && (
            <button
              type="button"
              onClick={() => openConversationWith({ participantId: provider._id })}
              className="btn btn-secondary"
              style={{ width: '100%', marginBottom: '16px', minHeight: '42px' }}
            >
              <MessageSquare size={14} />
              <span>Message on Platform</span>
            </button>
          )}

          <div className="direct-settlement-box">
            <ShieldCheck size={17} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>No online payment.</strong>{' '}
              Personal numbers remain private — coordinate via QuickRepair platform chat, voice notes, call & location.
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
