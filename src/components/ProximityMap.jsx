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
      attribution: '&copy; OpenStreetMap',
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
      map.setView([centerLat, centerLng], radiusKm && Number(radiusKm) <= 5 ? 13 : 12);

      const userIcon = L.divIcon({
        className: '',
        html: `<div class="qrs-user-pin">${selectable ? 'Selected Pin' : 'Your Location'}</div>`,
        iconAnchor: [48, 15]
      });
      L.marker([centerLat, centerLng], { icon: userIcon }).addTo(group);

      if (radiusKm && radiusKm !== 'all' && Number(radiusKm) > 0 && !selectable) {
        L.circle([centerLat, centerLng], {
          radius: Number(radiusKm) * 1000,
          color: '#181818',
          weight: 1,
          dashArray: '4 4',
          fillColor: '#181818',
          fillOpacity: 0.03
        }).addTo(group);
      }
    }

    ustads.forEach((u) => {
      const coords = u.location?.coordinates;
      if (!Array.isArray(coords) || coords.length !== 2) return;
      const [uLng, uLat] = coords;
      if (Number.isNaN(uLat) || Number.isNaN(uLng)) return;

      const rating = u.credibility?.averageRating ? `${u.credibility.averageRating.toFixed(1)} ★` : 'New';
      const price = `PKR ${u.startingVisitFeePkr || 500}`;

      const pinIcon = L.divIcon({
        className: '',
        html: `<div class="qrs-map-pin">${price} · ${rating}</div>`,
        iconAnchor: [52, 16]
      });

      const marker = L.marker([uLat, uLng], { icon: pinIcon }).addTo(group);
      const safeName = String(u.fullName || 'Service Provider').replace(/[<>&"]/g, '');
      const safeProf = String(u.profession || '').replace(/[<>&"]/g, '');
      const safeArea = String(u.area || u.city || '').replace(/[<>&"]/g, '');

      marker.bindPopup(
        `<div style="min-width:196px;font-family:Inter,sans-serif;padding:2px">
          <div style="font-weight:700;color:#181818;font-size:13.5px">${safeName}</div>
          <div style="font-size:12px;color:#6B6B65;margin:2px 0 6px">${safeProf}</div>
          <div style="font-size:12px;color:#181818;font-weight:600">${safeArea} · PKR ${u.startingVisitFeePkr || 500} visit</div>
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
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        border: '1px solid var(--border-hairline)',
        position: 'relative',
        zIndex: 1
      }}
    >
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {selectable && (
        <div
          style={{
            position: 'absolute',
            bottom: '12px',
            left: '12px',
            zIndex: 500,
            background: 'rgba(24, 24, 24, 0.86)',
            color: '#fff',
            padding: '5px 12px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 500
          }}
        >
          Click anywhere on map to adjust your exact pin
        </div>
      )}
    </div>
  );
}
