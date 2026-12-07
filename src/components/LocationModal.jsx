import React, { useState } from 'react';
import { MapPin, Navigation, X, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function LocationModal() {
  const {
    locationModalOpen,
    setLocationModalOpen,
    locations,
    viewerLocation,
    updateViewerLocation,
    detectBrowserGps
  } = useApp();

  const [selectedCity, setSelectedCity] = useState(viewerLocation.city || 'Karachi');

  if (!locationModalOpen) return null;

  const cityObj =
    locations.find((c) => c.city.toLowerCase() === selectedCity.toLowerCase()) || locations[0];

  const handleSelectArea = (city, areaObj) => {
    updateViewerLocation({
      city,
      area: areaObj.name,
      lng: areaObj.coords[0],
      lat: areaObj.coords[1],
      source: 'neighborhood'
    });
    setLocationModalOpen(false);
  };

  return (
    <div className="modal-backdrop" onClick={() => setLocationModalOpen(false)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={20} color="var(--qrs-green)" />
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--qrs-ink)' }}>
              Set Your Location for Closest Ustads
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setLocationModalOpen(false)}
            className="btn btn-ghost btn-sm"
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '13.5px', color: 'var(--qrs-muted)', marginBottom: '14px' }}>
          Quick Repair Solutions ranks skilled laborers closest to your doorstep first. Use live GPS
          or pick your city and neighborhood below:
        </p>

        <button
          type="button"
          onClick={() => detectBrowserGps(() => setLocationModalOpen(false))}
          className="btn btn-primary"
          style={{ width: '100%', marginBottom: '18px' }}
        >
          <Navigation size={17} />
          <span>Use My Current GPS Location (1-Tap)</span>
        </button>

        <div style={{ marginBottom: '14px' }}>
          <label className="form-label">Choose City</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {locations.map((loc) => (
              <button
                key={loc.city}
                type="button"
                onClick={() => setSelectedCity(loc.city)}
                className={`btn btn-sm ${
                  selectedCity === loc.city ? 'btn-primary' : 'btn-ghost'
                }`}
              >
                {loc.city}
              </button>
            ))}
          </div>
        </div>

        {cityObj && (
          <div>
            <label className="form-label">Select Neighborhood in {cityObj.city}</label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: '8px'
              }}
            >
              {cityObj.areas.map((area) => {
                const isCurrent =
                  viewerLocation.city === cityObj.city && viewerLocation.area === area.name;
                return (
                  <button
                    key={area.name}
                    type="button"
                    onClick={() => handleSelectArea(cityObj.city, area)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: isCurrent
                        ? '1.5px solid var(--qrs-green)'
                        : '1px solid var(--qrs-border)',
                      background: isCurrent ? 'var(--qrs-green-soft)' : '#fff',
                      fontWeight: isCurrent ? 700 : 500,
                      fontSize: '13.5px',
                      color: 'var(--qrs-ink)'
                    }}
                  >
                    <span>{area.name}</span>
                    {isCurrent && <Check size={15} color="var(--qrs-green)" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
