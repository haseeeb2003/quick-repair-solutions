import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Navigation,
  Eye,
  EyeOff,
  Wrench,
  Home
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import TradeIcon from '../components/TradeIcon';
import ListenButton from '../components/ListenButton';
import VoiceRecorder from '../components/VoiceRecorder';
import ProximityMap from '../components/ProximityMap';

export default function SignupPage() {
  const { signup, trades, locations, viewerLocation, lang, notify } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState(
    searchParams.get('role') === 'laborer' ? 'laborer' : 'client'
  );
  const [step, setStep] = useState(1);
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
    password: '',
    primaryTrade: 'electrical',
    skills: ['House Wiring', 'Breaker & DB Panel'],
    voiceBioUrl: '',
    bio: '',
    city: viewerLocation.city || 'Karachi',
    area: viewerLocation.area || 'Gulshan-e-Iqbal',
    lat: viewerLocation.lat || 24.9207,
    lng: viewerLocation.lng || 67.0924,
    serviceRadiusKm: 12,
    startingVisitFeePkr: 500
  });

  const selectedTradeMeta =
    trades.find((t) => t.id === form.primaryTrade) || trades[0] || null;

  useEffect(() => {
    if (selectedTradeMeta) {
      setForm((prev) => ({
        ...prev,
        skills: selectedTradeMeta.commonSkills.slice(0, 3),
        startingVisitFeePkr: selectedTradeMeta.defaultVisitFeePkr || 500
      }));
    }
  }, [form.primaryTrade, trades.length]);

  const cityObj =
    locations.find((c) => c.city === form.city) || locations[0] || null;

  const handleCityChange = (nextCity) => {
    const found = locations.find((c) => c.city === nextCity);
    const firstArea = found?.areas?.[0];
    setForm((prev) => ({
      ...prev,
      city: nextCity,
      area: firstArea ? firstArea.name : prev.area,
      lng: firstArea ? firstArea.coords[0] : prev.lng,
      lat: firstArea ? firstArea.coords[1] : prev.lat
    }));
  };

  const handleAreaChange = (nextArea) => {
    const areaObj = cityObj?.areas?.find((a) => a.name === nextArea);
    setForm((prev) => ({
      ...prev,
      area: nextArea,
      ...(areaObj ? { lng: areaObj.coords[0], lat: areaObj.coords[1] } : {})
    }));
  };

  const toggleSkillChip = (sk) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.includes(sk)
        ? prev.skills.filter((s) => s !== sk)
        : [...prev.skills, sk]
    }));
  };

  const detectStepGps = () => {
    if (!navigator.geolocation) {
      notify('GPS not supported — tap your neighborhood from the list.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          lat: Math.round(pos.coords.latitude * 10000) / 10000,
          lng: Math.round(pos.coords.longitude * 10000) / 10000
        }));
        notify('Exact GPS location detected!');
      },
      () => notify('Could not read GPS — pick your city & area below.', 'error')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setSubmitting(true);
      const created = await signup({
        fullName: form.fullName,
        phoneNumber: form.phoneNumber,
        email: form.email || undefined,
        password: form.password,
        role: roleTab,
        preferredLanguage: lang,
        city: form.city,
        area: form.area,
        coordinates: [form.lng, form.lat],
        ...(roleTab === 'laborer' && {
          primaryTrade: form.primaryTrade,
          skills: form.skills,
          voiceBioUrl: form.voiceBioUrl,
          bio: form.bio,
          serviceRadiusKm: Number(form.serviceRadiusKm),
          startingVisitFeePkr: Number(form.startingVisitFeePkr)
        })
      });
      notify(`Account created! Welcome, ${created.fullName}.`);
      navigate(created.role === 'laborer' ? '/dashboard' : '/explore');
    } catch (err) {
      setError(err.message || 'Could not create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="qrs-container" style={{ padding: '32px 20px 56px', maxWidth: '840px' }}>
      <div className="qrs-card" style={{ padding: '28px' }}>
        {/* Role Switch Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '10px',
            marginBottom: '24px'
          }}
        >
          <button
            type="button"
            onClick={() => {
              setRoleTab('client');
              setError('');
            }}
            style={{
              padding: '14px',
              borderRadius: '12px',
              border:
                roleTab === 'client'
                  ? '2px solid var(--qrs-green)'
                  : '1.5px solid var(--qrs-border)',
              background: roleTab === 'client' ? 'var(--qrs-green-soft)' : '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontWeight: 700,
              color: 'var(--qrs-ink)'
            }}
          >
            <Home size={19} color="var(--qrs-green)" />
            <span>I Need a Repair (Client)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRoleTab('laborer');
              setStep(1);
              setError('');
            }}
            style={{
              padding: '14px',
              borderRadius: '12px',
              border:
                roleTab === 'laborer'
                  ? '2px solid var(--qrs-green)'
                  : '1.5px solid var(--qrs-border)',
              background: roleTab === 'laborer' ? 'var(--qrs-green-soft)' : '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontWeight: 700,
              color: 'var(--qrs-ink)'
            }}
          >
            <Wrench size={19} color="var(--qrs-green)" />
            <span>I Am a Skilled Ustad / کاریگر</span>
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: 'var(--qrs-danger-soft)',
              color: 'var(--qrs-danger)',
              fontWeight: 600,
              marginBottom: '16px'
            }}
          >
            {error}
          </div>
        )}

        {/* CLIENT 1-STEP SIMPLE SIGNUP */}
        {roleTab === 'client' ? (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                  Create Free Homeowner Account
                </h1>
                <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)' }}>
                  Find verified Ustads closest to your street — 0% fee, no credit card ever.
                </p>
              </div>
              <ListenButton text="Fill your name, mobile number, city, neighborhood, and password to create a free homeowner account." />
            </div>

            <div className="grid-2">
              <div>
                <label className="form-label">Full Name *</label>
                <input
                  className="form-input"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g. Ali Raza"
                />
              </div>
              <div>
                <label className="form-label">Mobile Number (03XX-XXXXXXX) *</label>
                <input
                  className="form-input"
                  required
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  placeholder="03001234567"
                />
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label className="form-label">Email (Optional)</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Optional email"
                />
              </div>
              <div>
                <label className="form-label">Create Password *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="form-input"
                    required
                    minLength={4}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="At least 4 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    style={{ position: 'absolute', right: '12px', top: '12px', border: 'none', background: 'none' }}
                  >
                    {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label className="form-label">Your City</label>
                <select
                  className="form-select"
                  value={form.city}
                  onChange={(e) => handleCityChange(e.target.value)}
                >
                  {locations.map((l) => (
                    <option key={l.city} value={l.city}>
                      {l.city}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Your Neighborhood</label>
                <select
                  className="form-select"
                  value={form.area}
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

            <button type="submit" disabled={submitting} className="btn btn-primary btn-lg">
              <span>{submitting ? 'Creating Account...' : 'Create Free Account'}</span>
            </button>
          </form>
        ) : (
          /* LABORER 3-STEP ICON-FIRST & VOICE VISUAL WIZARD */
          <form onSubmit={handleSubmit}>
            {/* Step Progress Indicator */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                marginBottom: '20px',
                flexWrap: 'wrap'
              }}
            >
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { n: 1, label: '1. Pick Trade & Mobile' },
                  { n: 2, label: '2. Tap Skills & Voice Intro' },
                  { n: 3, label: '3. Location Pin & Visit Fee' }
                ].map((s) => (
                  <span
                    key={s.n}
                    className={`badge ${step === s.n ? 'badge-green' : 'badge-neutral'}`}
                    style={{ padding: '6px 12px', fontSize: '12.5px' }}
                  >
                    {s.label}
                  </span>
                ))}
              </div>

              <ListenButton
                text={
                  step === 1
                    ? 'Step 1 of 3. Tap the picture of your skilled work, then enter your name, mobile number, and a 4 digit PIN or password. No email is needed.'
                    : step === 2
                      ? 'Step 2 of 3. Tap the green buttons for the jobs you know how to do. Then tap the microphone button to speak for 20 seconds about your experience.'
                      : 'Step 3 of 3. Tap Detect My GPS Location or choose your neighborhood so nearby houses can find you, and set your starting visit fee.'
                }
              />
            </div>

            {/* STEP 1: VISUAL TRADE CARDS + NAME + MOBILE + PIN */}
            {step === 1 && (
              <div style={{ display: 'grid', gap: '18px' }}>
                <div>
                  <h1 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '4px' }}>
                    Step 1: Tap Your Skilled Work (اپنا ہنر منتخب کریں)
                  </h1>
                  <p style={{ fontSize: '13.5px', color: 'var(--qrs-muted)' }}>
                    No email address required — just tap your trade card below and enter your mobile
                    number.
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
                    gap: '10px'
                  }}
                >
                  {trades.map((tr) => {
                    const active = form.primaryTrade === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => setForm({ ...form, primaryTrade: tr.id })}
                        style={{
                          textAlign: 'left',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          border: active
                            ? '2.5px solid var(--qrs-green)'
                            : '1px solid var(--qrs-border)',
                          background: active ? 'var(--qrs-green-soft)' : '#fff',
                          padding: 0
                        }}
                      >
                        <img
                          src={tr.image}
                          alt={tr.nameEn}
                          width="220"
                          height="92"
                          style={{ width: '100%', height: '86px', objectFit: 'cover' }}
                        />
                        <div style={{ padding: '9px 10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13.5px', color: 'var(--qrs-ink)' }}>
                            <TradeIcon tradeId={tr.id} size={15} />
                            <span>{tr.nameEn}</span>
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--qrs-muted)', marginTop: '2px' }}>
                            {tr.nameUr}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid-3">
                  <div>
                    <label className="form-label">Your Name (نام) *</label>
                    <input
                      className="form-input"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="e.g. Ustad Rashid"
                    />
                  </div>
                  <div>
                    <label className="form-label">Mobile Number (موبائل نمبر) *</label>
                    <input
                      className="form-input"
                      required
                      value={form.phoneNumber}
                      onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                      placeholder="03001234567"
                    />
                  </div>
                  <div>
                    <label className="form-label">4+ Digit PIN / Password *</label>
                    <input
                      type={showPass ? 'text' : 'password'}
                      className="form-input"
                      required
                      minLength={4}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Simple PIN or password"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!form.fullName.trim() || !form.phoneNumber.trim() || form.password.length < 4) {
                        setError('Please enter your name, mobile number, and at least a 4-character PIN/password.');
                        return;
                      }
                      setError('');
                      setStep(2);
                    }}
                    className="btn btn-primary btn-lg"
                  >
                    <span>Next: Tap Skills & Voice</span>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: TAPPABLE SKILL CHIPS + VOICE BIO RECORDER */}
            {step === 2 && (
              <div style={{ display: 'grid', gap: '18px' }}>
                <div>
                  <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '4px' }}>
                    Step 2: Tap Your Skills & Record Voice Intro
                  </h2>
                  <p style={{ fontSize: '13.5px', color: 'var(--qrs-muted)' }}>
                    Tap all the tasks you perform. You can record your voice instead of typing!
                  </p>
                </div>

                <div>
                  <label className="form-label">Tap Skills You Offer</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {(selectedTradeMeta?.commonSkills || []).map((sk) => {
                      const active = form.skills.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => toggleSkillChip(sk)}
                          className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`}
                        >
                          {active && <CheckCircle2 size={14} />}
                          <span>{sk}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="form-label">
                    Voice Introduction (Recommended — No Typing Needed!)
                  </label>
                  <VoiceRecorder
                    valueUrl={form.voiceBioUrl}
                    onUploaded={(url) => setForm({ ...form, voiceBioUrl: url })}
                  />
                </div>

                <div>
                  <label className="form-label">Short Text Note (Optional)</label>
                  <textarea
                    className="form-textarea"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    placeholder="Optional — if left blank, we automatically create a neat summary from your selected skills."
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="btn btn-ghost"
                  >
                    <ArrowLeft size={17} />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="btn btn-primary btn-lg"
                  >
                    <span>Next: Set Location & Visit Fee</span>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: 1-TAP GPS / PIN MAP + AREA + VISIT FEE */}
            {step === 3 && (
              <div style={{ display: 'grid', gap: '18px' }}>
                <div>
                  <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '4px' }}>
                    Step 3: Where Do You Work & Visit Fee?
                  </h2>
                  <p style={{ fontSize: '13.5px', color: 'var(--qrs-muted)' }}>
                    Homeowners closest to your pin will see you at the top of search results.
                  </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={detectStepGps}
                    className="btn btn-outline"
                  >
                    <Navigation size={16} />
                    <span>Detect My Current GPS Location</span>
                  </button>
                  <span style={{ fontSize: '13px', color: 'var(--qrs-muted)' }}>
                    or choose City & Area / tap the map below:
                  </span>
                </div>

                <div className="grid-2">
                  <div>
                    <label className="form-label">City</label>
                    <select
                      className="form-select"
                      value={form.city}
                      onChange={(e) => handleCityChange(e.target.value)}
                    >
                      {locations.map((l) => (
                        <option key={l.city} value={l.city}>
                          {l.city}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Base Neighborhood / Stand</label>
                    <select
                      className="form-select"
                      value={form.area}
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

                <ProximityMap
                  centerLat={form.lat}
                  centerLng={form.lng}
                  height="230px"
                  selectable
                  onSelectCoords={({ lat, lng }) => setForm({ ...form, lat, lng })}
                />

                <div className="grid-2">
                  <div>
                    <label className="form-label">
                      Starting Visit / Fault Check Fee (PKR — Paid Direct to You)
                    </label>
                    <input
                      type="number"
                      min="200"
                      step="50"
                      className="form-input"
                      value={form.startingVisitFeePkr}
                      onChange={(e) => setForm({ ...form, startingVisitFeePkr: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="form-label">
                      Travel Radius Around Your Area: <strong>{form.serviceRadiusKm} km</strong>
                    </label>
                    <input
                      type="range"
                      min="3"
                      max="30"
                      value={form.serviceRadiusKm}
                      onChange={(e) => setForm({ ...form, serviceRadiusKm: e.target.value })}
                      style={{ width: '100%', marginTop: '12px', accentColor: 'var(--qrs-green)' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => setStep(2)} className="btn btn-ghost">
                    <ArrowLeft size={17} />
                    <span>Back</span>
                  </button>
                  <button type="submit" disabled={submitting} className="btn btn-primary btn-lg">
                    <CheckCircle2 size={18} />
                    <span>{submitting ? 'Registering Ustad...' : 'Finish & Go Live for Free'}</span>
                  </button>
                </div>
              </div>
            )}
          </form>
        )}

        <p style={{ textAlign: 'center', marginTop: '22px', fontSize: '14px', color: 'var(--qrs-muted)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--qrs-green)', fontWeight: 700 }}>
            Log In Here
          </Link>
        </p>
      </div>
    </div>
  );
}
