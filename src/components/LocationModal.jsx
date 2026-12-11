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
            marginBottom: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={18} color="var(--accent)" />
            <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Choose your neighborhood</h3>
          </div>
          <button
            type="button"
            onClick={() => setLocationModalOpen(false)}
            className="save-icon-btn"
          >
            <X size={17} />
          </button>
        </div>

        <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)', marginBottom: '18px' }}>
          Craftsmen are ranked by distance from your location combined with verified client
          credibility.
        </p>

        <button
          type="button"
          onClick={() => detectBrowserGps(() => setLocationModalOpen(false))}
          className="btn btn-dark"
          style={{ width: '100%', marginBottom: '22px' }}
        >
          <Navigation size={15} />
          <span>Use current GPS location</span>
        </button>

        <div style={{ marginBottom: '16px' }}>
          <label className="form-label">City</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            {locations.map((loc) => (
              <button
                key={loc.city}
                type="button"
                onClick={() => setSelectedCity(loc.city)}
                className={`filter-chip-toggle ${selectedCity === loc.city ? 'active' : ''}`}
              >
                {loc.city}
              </button>
            ))}
          </div>
        </div>

        {cityObj && (
          <div>
            <label className="form-label">Neighborhoods in {cityObj.city}</label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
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
                      borderRadius: 'var(--radius-sm)',
                      border: isCurrent
                        ? '1.5px solid var(--ink-primary)'
                        : '1px solid var(--border-hairline)',
                      background: isCurrent ? 'var(--bg-stone)' : '#fff',
                      fontWeight: isCurrent ? 600 : 400,
                      fontSize: '13.5px',
                      color: 'var(--ink-primary)'
                    }}
                  >
                    <span>{area.name}</span>
                    {isCurrent && <Check size={14} color="var(--accent)" />}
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
