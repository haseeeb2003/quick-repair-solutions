import React, { useState } from 'react';
import { Save, Upload, Navigation, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { uploadMediaFile, resolveMediaUrl } from '../api/client';
import VoiceRecorder from '../components/VoiceRecorder';
import ProximityMap from '../components/ProximityMap';
import ListenButton from '../components/ListenButton';

export default function ProfileSettingsPage() {
  const { user, updateProfile, trades, locations, notify } = useApp();

  const coords = user?.location?.coordinates || [67.0924, 24.9207];
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    avatarUrl: user?.avatarUrl || '/brand/default-avatar.svg',
    primaryTrade: user?.primaryTrade || 'electrical',
    profession: user?.profession || '',
    skills: (user?.skills || []).join(', '),
    bio: user?.bio || '',
    voiceBioUrl: user?.voiceBioUrl || '',
    startingVisitFeePkr: user?.startingVisitFeePkr || 500,
    serviceRadiusKm: user?.serviceRadiusKm || 12,
    isAvailableNow: user?.isAvailableNow ?? true,
    city: user?.city || 'Karachi',
    area: user?.area || 'Gulshan-e-Iqbal',
    lng: coords[0],
    lat: coords[1]
  });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const cityObj = locations.find((c) => c.city === form.city) || locations[0];

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const res = await uploadMediaFile('image', file, file.name);
      setForm((prev) => ({ ...prev, avatarUrl: res.url }));
      notify('Profile photo uploaded! Click Save Changes to apply.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleCityChange = (nextCity) => {
    const cObj = locations.find((c) => c.city === nextCity);
    const aObj = cObj?.areas?.[0];
    setForm((prev) => ({
      ...prev,
      city: nextCity,
      area: aObj ? aObj.name : prev.area,
      lng: aObj ? aObj.coords[0] : prev.lng,
      lat: aObj ? aObj.coords[1] : prev.lat
    }));
  };

  const handleAreaChange = (nextArea) => {
    const aObj = cityObj?.areas?.find((a) => a.name === nextArea);
    setForm((prev) => ({
      ...prev,
      area: nextArea,
      ...(aObj ? { lng: aObj.coords[0], lat: aObj.coords[1] } : {})
    }));
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          lat: Math.round(pos.coords.latitude * 10000) / 10000,
          lng: Math.round(pos.coords.longitude * 10000) / 10000
        }));
        notify('GPS pin updated on map!');
      },
      () => notify('GPS permission declined — tap anywhere on the map instead.', 'error')
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await updateProfile({
        fullName: form.fullName,
        email: form.email,
        avatarUrl: form.avatarUrl,
        city: form.city,
        area: form.area,
        coordinates: [form.lng, form.lat],
        ...(user.role === 'laborer' && {
          primaryTrade: form.primaryTrade,
          profession: form.profession,
          skills: form.skills,
          bio: form.bio,
          voiceBioUrl: form.voiceBioUrl,
          startingVisitFeePkr: Number(form.startingVisitFeePkr),
          serviceRadiusKm: Number(form.serviceRadiusKm),
          isAvailableNow: form.isAvailableNow
        })
      });
      notify('Profile and proximity location saved!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="qrs-container" style={{ padding: '32px 20px 56px', maxWidth: '820px' }}>
      <form onSubmit={handleSave} className="qrs-card" style={{ padding: '28px', display: 'grid', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
              Profile, Voice Bio & GPS Location Settings
            </h1>
            <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)' }}>
              Registered Mobile: <strong>{user?.phoneNumber}</strong>
            </p>
          </div>
          <ListenButton text="Update your photo, voice bio, working neighborhood pin, and starting visit fee, then tap Save Changes." />
        </div>

        {/* Avatar Row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <img
            src={resolveMediaUrl(form.avatarUrl)}
            alt={form.fullName}
            width="72"
            height="72"
            style={{ width: '72px', height: '72px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--qrs-green)' }}
          />
          <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={15} />
            <span>{uploadingAvatar ? 'Uploading...' : 'Upload Profile Photo'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              style={{ display: 'none' }}
            />
          </label>
        </div>

        <div className="grid-2">
          <div>
            <label className="form-label">Full Name *</label>
            <input
              className="form-input"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label">Email (Optional)</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
        </div>

        {user?.role === 'laborer' && (
          <>
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '12px',
                background: form.isAvailableNow ? 'var(--qrs-green-soft)' : 'var(--qrs-bg)',
                border: '1px solid var(--qrs-green-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px'
              }}
            >
              <div>
                <strong style={{ display: 'block', color: 'var(--qrs-ink)' }}>
                  Live Work Availability Status
                </strong>
                <span style={{ fontSize: '13px', color: 'var(--qrs-muted)' }}>
                  Keep ON to receive a +10 ranking boost in nearby client searches.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, isAvailableNow: !form.isAvailableNow })}
                className={`btn ${form.isAvailableNow ? 'btn-primary' : 'btn-ghost'}`}
              >
                <CheckCircle2 size={16} />
                <span>{form.isAvailableNow ? 'Available Now (ON)' : 'Busy (OFF)'}</span>
              </button>
            </div>

            <div className="grid-2">
              <div>
                <label className="form-label">Primary Hard-Labor Trade</label>
                <select
                  className="form-select"
                  value={form.primaryTrade}
                  onChange={(e) => setForm({ ...form, primaryTrade: e.target.value })}
                >
                  {trades.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.nameEn} ({tr.nameUr})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Headline / Title</label>
                <input
                  className="form-input"
                  value={form.profession}
                  onChange={(e) => setForm({ ...form, profession: e.target.value })}
                  placeholder="e.g. Master House Electrician (10 Yrs)"
                />
              </div>
            </div>

            <div>
              <label className="form-label">Skills (comma separated)</label>
              <input
                className="form-input"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
              />
            </div>

            <div>
              <label className="form-label">30-Second Voice Introduction</label>
              <VoiceRecorder
                valueUrl={form.voiceBioUrl}
                onUploaded={(url) => setForm({ ...form, voiceBioUrl: url })}
              />
            </div>

            <div>
              <label className="form-label">About Your Workmanship</label>
              <textarea
                className="form-textarea"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
            </div>

            <div className="grid-2">
              <div>
                <label className="form-label">Starting Visit Fee (PKR — Direct)</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.startingVisitFeePkr}
                  onChange={(e) => setForm({ ...form, startingVisitFeePkr: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label">Service Radius: {form.serviceRadiusKm} km</label>
                <input
                  type="range"
                  min="3"
                  max="35"
                  value={form.serviceRadiusKm}
                  onChange={(e) => setForm({ ...form, serviceRadiusKm: e.target.value })}
                  style={{ width: '100%', marginTop: '12px', accentColor: 'var(--qrs-green)' }}
                />
              </div>
            </div>
          </>
        )}

        {/* Geospatial Pin */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>
              Base Neighborhood & Exact Map Pin
            </label>
            <button type="button" onClick={handleDetectGps} className="btn btn-outline btn-sm">
              <Navigation size={14} /> Use Current GPS
            </button>
          </div>

          <div className="grid-2" style={{ marginBottom: '12px' }}>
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

          <ProximityMap
            centerLat={form.lat}
            centerLng={form.lng}
            height="230px"
            selectable
            onSelectCoords={({ lat, lng }) => setForm({ ...form, lat, lng })}
          />
        </div>

        <button type="submit" disabled={saving} className="btn btn-primary btn-lg">
          <Save size={18} />
          <span>{saving ? 'Saving Profile...' : 'Save Changes'}</span>
        </button>
      </form>
    </div>
  );
}
