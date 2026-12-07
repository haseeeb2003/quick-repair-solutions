import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Map as MapIcon,
  LayoutList,
  Navigation,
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
    detectBrowserGps,
    lang
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [browseMode, setBrowseMode] = useState(searchParams.get('tab') || 'ustads'); // 'ustads' | 'services'
  const [viewLayout, setViewLayout] = useState('split'); // 'list' | 'split'
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [city, setCity] = useState('all');
  const [radiusKm, setRadiusKm] = useState('25');
  const [availableNow, setAvailableNow] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minRating, setMinRating] = useState('');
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
    if (minRating) params.set('minRating', minRating);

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
    minRating,
    sort
  ]);

  const handleResetFilters = () => {
    setQ('');
    setCategory('all');
    setCity('all');
    setRadiusKm('all');
    setAvailableNow(false);
    setVerifiedOnly(false);
    setMinRating('');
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
    <div className="qrs-container" style={{ padding: '26px 20px 40px' }}>
      {/* Top Filter & Proximity Bar */}
      <div className="qrs-card" style={{ padding: '20px', marginBottom: '20px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '16px'
          }}
        >
          <div>
            <h1 style={{ fontSize: '23px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
              Explore Local Hard-Labor Skilled Ustads
            </h1>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13.5px',
                color: 'var(--qrs-muted)',
                marginTop: '4px'
              }}
            >
              <MapPin size={15} color="var(--qrs-green)" />
              <span>
                Proximity anchor:{' '}
                <strong style={{ color: 'var(--qrs-ink)' }}>
                  {viewerLocation.area}, {viewerLocation.city}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                style={{
                  border: 'none',
                  background: 'none',
                  color: 'var(--qrs-green)',
                  fontWeight: 700,
                  textDecoration: 'underline'
                }}
              >
                Change Area
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => detectBrowserGps()}
                style={{
                  border: 'none',
                  background: 'none',
                  color: 'var(--qrs-green)',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Navigation size={13} /> Detect GPS
              </button>
            </div>
          </div>

          {/* Mode & Map Toggles */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setBrowseMode('ustads')}
              className={`btn btn-sm ${browseMode === 'ustads' ? 'btn-primary' : 'btn-ghost'}`}
            >
              Skilled Ustads
            </button>
            <button
              type="button"
              onClick={() => setBrowseMode('services')}
              className={`btn btn-sm ${browseMode === 'services' ? 'btn-primary' : 'btn-ghost'}`}
            >
              3-Tier Service Packages
            </button>
            <button
              type="button"
              onClick={() => setViewLayout(viewLayout === 'split' ? 'list' : 'split')}
              className="btn btn-outline btn-sm"
            >
              {viewLayout === 'split' ? <LayoutList size={15} /> : <MapIcon size={15} />}
              <span>{viewLayout === 'split' ? 'Cards Only' : 'Show Map'}</span>
            </button>
          </div>
        </div>

        {/* Trade Chips Row */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '7px',
            marginBottom: '14px'
          }}
        >
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`btn btn-sm ${category === 'all' ? 'btn-primary' : 'btn-ghost'}`}
          >
            All 9 Trades
          </button>
          {trades.map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() => setCategory(tr.id)}
              className={`btn btn-sm ${category === tr.id ? 'btn-primary' : 'btn-ghost'}`}
            >
              <TradeIcon tradeId={tr.id} size={14} />
              <span>{lang === 'ur' ? tr.nameUr : tr.nameEn}</span>
            </button>
          ))}
        </div>

        {/* Search & Fine Filters Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: '10px',
            alignItems: 'center'
          }}
        >
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="form-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Keyword, skill, or area..."
              style={{ paddingLeft: '36px', minHeight: '42px' }}
            />
            <Search
              size={16}
              color="var(--qrs-muted)"
              style={{ position: 'absolute', left: '12px', top: '13px' }}
            />
          </div>

          <select
            className="form-select"
            value={radiusKm}
            onChange={(e) => setRadiusKm(e.target.value)}
            style={{ minHeight: '42px' }}
            aria-label="Distance radius"
          >
            <option value="5">Within 5 km</option>
            <option value="10">Within 10 km</option>
            <option value="25">Within 25 km</option>
            <option value="50">Within 50 km</option>
            <option value="all">All Cities (No Radius Cap)</option>
          </select>

          <select
            className="form-select"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            style={{ minHeight: '42px' }}
            aria-label="Filter by city"
          >
            <option value="all">All Cities</option>
            {locations.map((l) => (
              <option key={l.city} value={l.city}>
                {l.city}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            style={{ minHeight: '42px' }}
            aria-label="Minimum rating"
          >
            <option value="">Any Rating</option>
            <option value="4.8">4.8★ & Above</option>
            <option value="4.5">4.5★ & Above</option>
            <option value="4.0">4.0★ & Above</option>
          </select>

          <select
            className="form-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            style={{ minHeight: '42px' }}
            aria-label="Sort results"
          >
            <option value="smart_match">Best Local Match (Closest + Top Rated)</option>
            <option value="nearest">Nearest Distance First (km)</option>
            <option value="credibility">Highest Credibility Score</option>
            <option value={browseMode === 'services' ? 'price_low' : 'rate_low'}>
              Lowest Starting Visit Fee
            </option>
          </select>
        </div>

        {/* Quick Check Toggles */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '1px solid var(--qrs-border-light)',
            fontSize: '13.5px'
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={availableNow}
                onChange={(e) => setAvailableNow(e.target.checked)}
              />
              <span>🟢 Available Right Now</span>
            </label>

            {browseMode === 'ustads' && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                />
                <span>✓ CNIC & Trade Verified Only</span>
              </label>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ color: 'var(--qrs-muted)', fontWeight: 600 }}>
              {loading ? 'Searching...' : `${totalCount} local results found`}
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn btn-ghost btn-sm"
            >
              <RotateCcw size={13} />
              <span>Show All Pakistan</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Map View */}
      {viewLayout === 'split' && (
        <div style={{ marginBottom: '22px' }}>
          <ProximityMap
            centerLat={viewerLocation.lat}
            centerLng={viewerLocation.lng}
            radiusKm={radiusKm}
            ustads={mapUstads}
            height="340px"
            onSelectUstad={(id) => navigate(`/ustad/${id}`)}
          />
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton" style={{ height: '290px' }} />
          ))}
        </div>
      ) : totalCount === 0 ? (
        <div className="qrs-card" style={{ padding: '42px 24px', textAlign: 'center' }}>
          <h3 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '8px' }}>
            No Ustads Found Within {radiusKm === 'all' ? 'These Filters' : `${radiusKm} km`}
          </h3>
          <p style={{ color: 'var(--qrs-muted)', marginBottom: '18px' }}>
            Try expanding your distance radius to "All Cities" or clearing your search filters to
            see all 26+ verified craftsmen across Pakistan.
          </p>
          <button type="button" onClick={handleResetFilters} className="btn btn-primary">
            Expand Radius & Show All Ustads
          </button>
        </div>
      ) : browseMode === 'ustads' ? (
        <div className="grid-3">
          {ustads.map((u) => (
            <UstadCard key={u._id} ustad={u} />
          ))}
        </div>
      ) : (
        <div className="grid-3">
          {services.map((s) => (
            <ServiceCard key={s._id} service={s} />
          ))}
        </div>
      )}
    </div>
  );
}
