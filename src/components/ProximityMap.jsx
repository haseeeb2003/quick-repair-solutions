import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function ProximityMap({
  centerLat = 24.9207,
  centerLng = 67.0924,
  radiusKm = 15,
  ustads = [],
  height = '420px',
  selectable = false,
  onSelectCoords,
  onSelectUstad
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 12,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    if (selectable && onSelectCoords) {
      map.on('click', (ev) => {
        onSelectCoords({
          lat: Math.round(ev.latlng.lat * 10000) / 10000,
          lng: Math.round(ev.latlng.lng * 10000) / 10000
        });
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const validCenter =
      typeof centerLat === 'number' &&
      typeof centerLng === 'number' &&
      !Number.isNaN(centerLat) &&
      !Number.isNaN(centerLng);

    if (validCenter) {
      map.setView([centerLat, centerLng], radiusKm && radiusKm <= 5 ? 13 : 12);

      const userIcon = L.divIcon({
        className: '',
        html: `<div class="qrs-user-pin">${selectable ? '📍 Selected Pin' : '📍 Your Area'}</div>`,
        iconAnchor: [52, 16]
      });
      L.marker([centerLat, centerLng], { icon: userIcon }).addTo(group);

      if (radiusKm && radiusKm !== 'all' && Number(radiusKm) > 0 && !selectable) {
        L.circle([centerLat, centerLng], {
          radius: Number(radiusKm) * 1000,
          color: '#14A800',
          weight: 1.5,
          fillColor: '#14A800',
          fillOpacity: 0.07
        }).addTo(group);
      }
    }

    ustads.forEach((u) => {
      const coords = u.location?.coordinates;
      if (!Array.isArray(coords) || coords.length !== 2) return;
      const [uLng, uLat] = coords;
      if (Number.isNaN(uLat) || Number.isNaN(uLng)) return;

      const rating = u.credibility?.averageRating ? `${u.credibility.averageRating}★` : 'New';
      const dist =
        typeof u.distanceKm === 'number' ? ` • ${u.distanceKm}km` : '';

      const pinIcon = L.divIcon({
        className: '',
        html: `<div class="qrs-map-pin">🛠️ ${rating}${dist}</div>`,
        iconAnchor: [48, 16]
      });

      const marker = L.marker([uLat, uLng], { icon: pinIcon }).addTo(group);
      const safeName = String(u.fullName || 'Ustad').replace(/[<>&"]/g, '');
      const safeProf = String(u.profession || '').replace(/[<>&"]/g, '');
      const safeArea = String(u.area || u.city || '').replace(/[<>&"]/g, '');

      marker.bindPopup(
        `<div style="min-width:190px;font-family:Inter,sans-serif">
          <div style="font-weight:700;color:#001E00;font-size:14px">${safeName}</div>
          <div style="font-size:12px;color:#5E6D55;margin:2px 0 6px">${safeProf}</div>
          <div style="font-size:12px;color:#14A800;font-weight:600">📍 ${safeArea} • PKR ${u.startingVisitFeePkr || 500} Visit</div>
        </div>`
      );

      if (onSelectUstad) {
        marker.on('dblclick', () => onSelectUstad(u._id));
      }
    });
  }, [centerLat, centerLng, radiusKm, ustads, selectable]);

  return (
    <div
      style={{
        width: '100%',
        height,
        borderRadius: '14px',
        overflow: 'hidden',
        border: '1px solid var(--qrs-border)',
        position: 'relative',
        zIndex: 1
      }}
    >
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {selectable && (
        <div
          style={{
            position: 'absolute',
            bottom: '10px',
            left: '10px',
            zIndex: 500,
            background: 'rgba(0, 30, 0, 0.82)',
            color: '#fff',
            padding: '5px 11px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 600
          }}
        >
          Tap anywhere on map to move your exact pin
        </div>
      )}
    </div>
  );
}
