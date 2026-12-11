import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Map as MapIcon,
  RotateCcw
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../api/client';
import UstadCard from '../components/UstadCard';
import ServiceCard from '../components/ServiceCard';
import ProximityMap from '../components/ProximityMap';
import TradeIcon from '../components/TradeIcon';

export default function ExplorePage() {
  const {
    trades,
    locations,
    viewerLocation,
    setLocationModalOpen,
    lang
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [browseMode, setBrowseMode] = useState(searchParams.get('tab') || 'ustads');
  const [showMap, setShowMap] = useState(true);
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [city, setCity] = useState('all');
  const [radiusKm, setRadiusKm] = useState('25');
  const [availableNow, setAvailableNow] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState('smart_match');

  const [ustads, setUstads] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const urlCat = searchParams.get('category');
    const urlQ = searchParams.get('q');
    if (urlCat) setCategory(urlCat);
    if (urlQ !== null) setQ(urlQ);
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      lat: String(viewerLocation.lat),
      lng: String(viewerLocation.lng),
      radiusKm,
      sort
    });
    if (category && category !== 'all') params.set('category', category);
    if (city && city !== 'all') params.set('city', city);
    if (q.trim()) params.set('q', q.trim());
    if (availableNow) params.set('availableNow', 'true');
    if (verifiedOnly) params.set('verifiedOnly', 'true');

    const endpoint = browseMode === 'services' ? '/api/services' : '/api/ustads';
    apiRequest(`${endpoint}?${params.toString()}`)
      .then((data) => {
        if (browseMode === 'services') {
          setServices(data.services || []);
        } else {
          setUstads(data.ustads || []);
        }
      })
      .catch(() => {
        setUstads([]);
        setServices([]);
      })
      .finally(() => setLoading(false));
  }, [
    browseMode,
    viewerLocation.lat,
    viewerLocation.lng,
    radiusKm,
    category,
    city,
    q,
    availableNow,
    verifiedOnly,
    sort
  ]);

  const handleResetFilters = () => {
    setQ('');
    setCategory('all');
    setCity('all');
    setRadiusKm('all');
    setAvailableNow(false);
    setVerifiedOnly(false);
    setSort('smart_match');
    setSearchParams({});
  };

  const mapUstads =
    browseMode === 'ustads'
      ? ustads
      : services
          .filter((s) => s.laborer)
          .map((s) => ({
            ...s.laborer,
            location: s.location || s.laborer.location,
            distanceKm: s.distanceKm
          }));

  const totalCount = browseMode === 'ustads' ? ustads.length : services.length;

  return (
    <div>
      {/* Sticky Airbnb / Upwork Category & Filter Ribbon */}
      <div className="explore-ribbon">
        <div className="qrs-container">
          <div className="explore-trade-strip">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`trade-tab-btn ${category === 'all' ? 'active' : ''}`}
            >
              <span>All Trades</span>
            </button>
            {trades.map((tr) => (
              <button
                key={tr.id}
                type="button"
                onClick={() => setCategory(tr.id)}
                className={`trade-tab-btn ${category === tr.id ? 'active' : ''}`}
              >
                <TradeIcon tradeId={tr.id} size={15} />
                <span>{lang === 'ur' ? tr.nameUr : tr.nameEn}</span>
              </button>
            ))}
          </div>

          <div className="explore-filter-bar">
            {/* Left Monochrome Filter Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="filter-chip-toggle"
                style={{ fontWeight: 600, color: 'var(--ink-primary)' }}
              >
                <MapPin size={13} color="var(--accent)" />
                <span>{viewerLocation.area}</span>
              </button>

              <div style={{ position: 'relative' }}>
                <Search
                  size={14}
                  color="var(--ink-tertiary)"
                  style={{ position: 'absolute', left: '11px', top: '11px' }}
                />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Filter skill or name..."
                  className="filter-pill-select"
                  style={{ paddingLeft: '30px', width: '175px' }}
                />
              </div>

              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value)}
                className="filter-pill-select"
                aria-label="Distance radius"
              >
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
                <option value="25">Within 25 km</option>
                <option value="50">Within 50 km</option>
                <option value="all">All Pakistan</option>
              </select>

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="filter-pill-select"
                aria-label="City filter"
              >
                <option value="all">All Cities</option>
                {locations.map((l) => (
                  <option key={l.city} value={l.city}>
                    {l.city}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setAvailableNow(!availableNow)}
                className={`filter-chip-toggle ${availableNow ? 'active' : ''}`}
              >
                <span className="live-dot" />
                <span>Available now</span>
              </button>

              {browseMode === 'ustads' && (
                <button
                  type="button"
                  onClick={() => setVerifiedOnly(!verifiedOnly)}
                  className={`filter-chip-toggle ${verifiedOnly ? 'active' : ''}`}
                >
                  <span>Verified ID</span>
                </button>
              )}
            </div>

            {/* Right Mode, Sort & Map Controls */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'inline-flex', background: 'var(--bg-stone)', padding: '3px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)' }}>
                <button
                  type="button"
                  onClick={() => setBrowseMode('ustads')}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-pill)',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    background: browseMode === 'ustads' ? '#ffffff' : 'transparent',
                    color: 'var(--ink-primary)',
                    boxShadow: browseMode === 'ustads' ? 'var(--shadow-subtle)' : 'none'
                  }}
                >
                  Providers
                </button>
                <button
                  type="button"
                  onClick={() => setBrowseMode('services')}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-pill)',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    background: browseMode === 'services' ? '#ffffff' : 'transparent',
                    color: 'var(--ink-primary)',
                    boxShadow: browseMode === 'services' ? 'var(--shadow-subtle)' : 'none'
                  }}
                >
                  Packages
                </button>
              </div>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="filter-pill-select"
                aria-label="Sort order"
              >
                <option value="smart_match">Sort: Best local match</option>
                <option value="nearest">Sort: Nearest distance</option>
                <option value="credibility">Sort: Highest credibility</option>
                <option value={browseMode === 'services' ? 'price_low' : 'rate_low'}>
                  Sort: Lowest visit fee
                </option>
              </select>

              <button
                type="button"
                onClick={() => setShowMap(!showMap)}
                className={`filter-chip-toggle ${showMap ? 'active' : ''}`}
              >
                <MapIcon size={14} />
                <span>{showMap ? 'Hide map' : 'Show map'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Results Workspace (Split Map or Full Grid) */}
      <div className="qrs-container">
        <div className={showMap ? 'explore-split' : ''} style={!showMap ? { padding: '24px 0 56px' } : undefined}>
          {/* Left Cards Column */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
                fontSize: '13.5px',
                color: 'var(--ink-tertiary)'
              }}
            >
              <span>
                {loading
                  ? 'Searching nearby craftsmen...'
                  : `${totalCount} ${browseMode === 'ustads' ? 'service providers' : 'service packages'} near ${viewerLocation.area}`}
              </span>
              {(category !== 'all' || city !== 'all' || q || availableNow || verifiedOnly || radiusKm !== 'all') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: 'var(--ink-primary)'
                  }}
                >
                  <RotateCcw size={12} />
                  <span>Show all Pakistan</span>
                </button>
              )}
            </div>

            {loading ? (
              <div className={showMap ? 'grid-2' : 'grid-3'}>
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="skeleton" style={{ height: '260px' }} />
                ))}
              </div>
            ) : totalCount === 0 ? (
              <div className="qrs-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
                  No craftsmen within {radiusKm === 'all' ? 'these filters' : `${radiusKm} km`}
                </h3>
                <p style={{ color: 'var(--ink-tertiary)', fontSize: '14px', marginBottom: '20px' }}>
                  Expand the search radius to view all 26+ verified craftsmen across cities.
                </p>
                <button type="button" onClick={handleResetFilters} className="btn btn-dark">
                  Expand to all cities
                </button>
              </div>
            ) : browseMode === 'ustads' ? (
              <div className={showMap ? 'grid-2' : 'grid-3'}>
                {ustads.map((u) => (
                  <UstadCard key={u._id} ustad={u} />
                ))}
              </div>
            ) : (
              <div className={showMap ? 'grid-2' : 'grid-3'}>
                {services.map((s) => (
                  <ServiceCard key={s._id} service={s} />
                ))}
              </div>
            )}
          </div>

          {/* Right Sticky Full-Height Map */}
          {showMap && (
            <div className="explore-sticky-map">
              <ProximityMap
                centerLat={viewerLocation.lat}
                centerLng={viewerLocation.lng}
                radiusKm={radiusKm}
                ustads={mapUstads}
                height="calc(100vh - 220px)"
                onSelectUstad={(id) => navigate(`/provider/${id}`)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
