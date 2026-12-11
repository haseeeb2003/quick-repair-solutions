import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  ArrowRight,
  ArrowLeft,
  Navigation,
  Eye,
  EyeOff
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
      notify('GPS not supported — select your neighborhood below.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          lat: Math.round(pos.coords.latitude * 10000) / 10000,
          lng: Math.round(pos.coords.longitude * 10000) / 10000
        }));
        notify('GPS pin updated.');
      },
      () => notify('GPS permission declined — select your neighborhood below.', 'error')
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
      notify(`Welcome to QuickRepair, ${created.fullName}`);
      const redirectTo = searchParams.get('redirect');
      if (redirectTo && redirectTo.startsWith('/')) {
        navigate(redirectTo, { replace: true });
      } else {
        navigate(created.role === 'laborer' ? '/dashboard' : '/explore');
      }
    } catch (err) {
      setError(err.message || 'Could not create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="qrs-container" style={{ padding: '44px 20px 72px', maxWidth: '780px' }}>
      <div className="qrs-card" style={{ padding: '36px 32px' }}>
        {/* Clean Upwork Role Segmented Switch */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
            padding: '5px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-stone)',
            border: '1px solid var(--border-hairline)',
            marginBottom: '28px'
          }}
        >
          <button
            type="button"
            onClick={() => {
              setRoleTab('client');
              setError('');
            }}
            style={{
              padding: '12px',
              borderRadius: 'var(--radius-sm)',
              background: roleTab === 'client' ? '#ffffff' : 'transparent',
              boxShadow: roleTab === 'client' ? 'var(--shadow-subtle)' : 'none',
              fontWeight: 600,
              fontSize: '14px',
              color: roleTab === 'client' ? 'var(--ink-primary)' : 'var(--ink-tertiary)'
            }}
          >
            I’m a homeowner hiring
          </button>

          <button
            type="button"
            onClick={() => {
              setRoleTab('laborer');
              setStep(1);
              setError('');
            }}
            style={{
              padding: '12px',
              borderRadius: 'var(--radius-sm)',
              background: roleTab === 'laborer' ? '#ffffff' : 'transparent',
              boxShadow: roleTab === 'laborer' ? 'var(--shadow-subtle)' : 'none',
              fontWeight: 600,
              fontSize: '14px',
              color: roleTab === 'laborer' ? 'var(--ink-primary)' : 'var(--ink-tertiary)'
            }}
          >
            I’m a service provider
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--danger-soft)',
              color: 'var(--danger)',
              fontWeight: 500,
              fontSize: '13.5px',
              marginBottom: '18px'
            }}
          >
            {error}
          </div>
        )}

        {roleTab === 'client' ? (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
              <div>
                <h1 style={{ fontSize: '25px', fontWeight: 700, marginBottom: '4px' }}>
                  Create homeowner account
                </h1>
                <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)' }}>
                  Connect directly with verified neighborhood craftsmen — zero platform fees.
                </p>
              </div>
              <ListenButton text="Fill your name, mobile number, city, neighborhood, and password to create a free homeowner account." />
            </div>

            <div className="grid-2">
              <div>
                <label className="form-label">Full name</label>
                <input
                  className="form-input"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Ali Raza"
                />
              </div>
              <div>
                <label className="form-label">Mobile number</label>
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
                <label className="form-label">Email (optional)</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="form-label">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="form-input"
                    required
                    minLength={4}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="4+ characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    style={{ position: 'absolute', right: '12px', top: '13px', color: 'var(--ink-tertiary)' }}
                  >
                    {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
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
                <label className="form-label">Neighborhood</label>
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
              <span>{submitting ? 'Creating account...' : 'Create free account'}</span>
            </button>
          </form>
        ) : (
          /* 3-STEP VISUAL LABORER ONBOARDING */
          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                paddingBottom: '18px',
                marginBottom: '22px',
                borderBottom: '1px solid var(--border-hairline)',
                flexWrap: 'wrap'
              }}
            >
              <div style={{ display: 'flex', gap: '16px', fontSize: '13px' }}>
                {[
                  { n: 1, label: '01 Trade & Mobile' },
                  { n: 2, label: '02 Skills & Voice' },
                  { n: 3, label: '03 Location & Rate' }
                ].map((s) => (
                  <span
                    key={s.n}
                    style={{
                      fontWeight: step === s.n ? 700 : 500,
                      color: step === s.n ? 'var(--ink-primary)' : 'var(--ink-faint)'
                    }}
                  >
                    {s.label}
                  </span>
                ))}
              </div>

              <ListenButton
                text={
                  step === 1
                    ? 'Step 1 of 3. Select your skilled work photograph, then enter your name, mobile phone number, and a 4 digit PIN. No email needed.'
                    : step === 2
                      ? 'Step 2 of 3. Tap the tasks you perform, and optionally record a 30 second voice introduction instead of typing.'
                      : 'Step 3 of 3. Set your neighborhood pin and starting visit fee.'
                }
              />
            </div>

            {step === 1 && (
              <div style={{ display: 'grid', gap: '20px' }}>
                <div>
                  <h1 style={{ fontSize: '23px', fontWeight: 700, marginBottom: '4px' }}>
                    Choose your trade · اپنا ہنر منتخب کریں
                  </h1>
                  <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
                    No email address required — register with your mobile number only.
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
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
                          borderRadius: 'var(--radius-sm)',
                          overflow: 'hidden',
                          border: active
                            ? '2px solid var(--ink-primary)'
                            : '1px solid var(--border-hairline)',
                          background: active ? 'var(--bg-stone)' : '#fff'
                        }}
                      >
                        <img
                          src={tr.image}
                          alt={tr.nameEn}
                          width="220"
                          height="88"
                          style={{ width: '100%', height: '84px', objectFit: 'cover' }}
                        />
                        <div style={{ padding: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' }}>
                            <TradeIcon tradeId={tr.id} size={14} />
                            <span>{tr.nameEn}</span>
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--ink-tertiary)', marginTop: '2px' }}>
                            {tr.nameUr}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid-3">
                  <div>
                    <label className="form-label">Full name (نام)</label>
                    <input
                      className="form-input"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Ahmed Khan"
                    />
                  </div>
                  <div>
                    <label className="form-label">Mobile number</label>
                    <input
                      className="form-input"
                      required
                      value={form.phoneNumber}
                      onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                      placeholder="03001234567"
                    />
                  </div>
                  <div>
                    <label className="form-label">4+ digit PIN / password</label>
                    <input
                      type={showPass ? 'text' : 'password'}
                      className="form-input"
                      required
                      minLength={4}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Simple PIN"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!form.fullName.trim() || !form.phoneNumber.trim() || form.password.length < 4) {
                        setError('Please enter your name, mobile number, and at least a 4-character PIN.');
                        return;
                      }
                      setError('');
                      setStep(2);
                    }}
                    className="btn btn-dark btn-lg"
                  >
                    <span>Continue</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div style={{ display: 'grid', gap: '20px' }}>
                <div>
                  <h2 style={{ fontSize: '23px', fontWeight: 700, marginBottom: '4px' }}>
                    Select your skills & optional voice intro
                  </h2>
                  <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
                    Tap the tasks you handle. You can speak into the microphone instead of typing.
                  </p>
                </div>

                <div>
                  <label className="form-label">Skills you offer</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {(selectedTradeMeta?.commonSkills || []).map((sk) => {
                      const active = form.skills.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => toggleSkillChip(sk)}
                          className={`filter-chip-toggle ${active ? 'active' : ''}`}
                        >
                          {active && <Check size={13} />}
                          <span>{sk}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="form-label">Voice introduction (optional — zero typing)</label>
                  <VoiceRecorder
                    valueUrl={form.voiceBioUrl}
                    onUploaded={(url) => setForm({ ...form, voiceBioUrl: url })}
                  />
                </div>

                <div>
                  <label className="form-label">Written summary (optional)</label>
                  <textarea
                    className="form-textarea"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    placeholder="If left blank, we generate a clean summary from your selected skills."
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <button type="button" onClick={() => setStep(1)} className="btn btn-secondary">
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                  <button type="button" onClick={() => setStep(3)} className="btn btn-dark btn-lg">
                    <span>Continue</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div style={{ display: 'grid', gap: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '23px', fontWeight: 700, marginBottom: '4px' }}>
                      Base neighborhood & visit estimate
                    </h2>
                    <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
                      Nearby households around this pin see your profile first.
                    </p>
                  </div>
                  <button type="button" onClick={detectStepGps} className="btn btn-secondary btn-sm">
                    <Navigation size={14} color="var(--accent)" />
                    <span>Use current GPS</span>
                  </button>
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
                    <label className="form-label">Neighborhood</label>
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
                  height="220px"
                  selectable
                  onSelectCoords={({ lat, lng }) => setForm({ ...form, lat, lng })}
                />

                <div className="grid-2">
                  <div>
                    <label className="form-label">Starting visit estimate (PKR — paid direct)</label>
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
                    <label className="form-label">Travel radius: {form.serviceRadiusKm} km</label>
                    <input
                      type="range"
                      min="3"
                      max="30"
                      value={form.serviceRadiusKm}
                      onChange={(e) => setForm({ ...form, serviceRadiusKm: e.target.value })}
                      style={{ width: '100%', marginTop: '12px', accentColor: 'var(--ink-primary)' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                  <button type="button" onClick={() => setStep(2)} className="btn btn-secondary">
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                  <button type="submit" disabled={submitting} className="btn btn-primary btn-lg">
                    <span>{submitting ? 'Publishing profile...' : 'Complete registration'}</span>
                  </button>
                </div>
              </div>
            )}
          </form>
        )}

        <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
          Already have an account?{' '}
          <Link
            to={
              searchParams.get('redirect')
                ? `/login?redirect=${encodeURIComponent(searchParams.get('redirect'))}`
                : '/login'
            }
            style={{ color: 'var(--ink-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: '3px' }}
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
