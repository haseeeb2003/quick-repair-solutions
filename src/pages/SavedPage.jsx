import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';
import UstadCard from '../components/UstadCard';
import ServiceCard from '../components/ServiceCard';

export default function SavedPage() {
  const { user } = useApp();
  const [savedLaborers, setSavedLaborers] = useState([]);
  const [savedServices, setSavedServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiRequest('/api/saved')
      .then((res) => {
        setSavedLaborers(res.savedLaborers || []);
        setSavedServices(res.savedServices || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, user?.savedLaborers?.length, user?.savedServices?.length]);

  const total = savedLaborers.length + savedServices.length;

  return (
    <div className="qrs-container" style={{ padding: '32px 20px 56px' }}>
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
          Saved Ustads & Service Packages
        </h1>
        <p style={{ color: 'var(--qrs-muted)', fontSize: '14px' }}>
          Keep your trusted neighborhood electricians, plumbers, and craftsmen one tap away.
        </p>
      </div>

      {loading ? (
        <div className="grid-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: '260px' }} />
          ))}
        </div>
      ) : total === 0 ? (
        <div className="qrs-card" style={{ padding: '44px 24px', textAlign: 'center' }}>
          <Heart size={34} color="var(--qrs-green)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '6px' }}>
            No Saved Favorites Yet
          </h3>
          <p style={{ color: 'var(--qrs-muted)', marginBottom: '18px' }}>
            Tap the heart icon on any Ustad or Service card to save them here for quick access.
          </p>
          <Link to="/explore" className="btn btn-primary">
            Explore Nearby Ustads
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '28px' }}>
          {savedLaborers.length > 0 && (
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px' }}>
                Saved Skilled Ustads ({savedLaborers.length})
              </h2>
              <div className="grid-3">
                {savedLaborers.map((u) => (
                  <UstadCard key={u._id} ustad={u} />
                ))}
              </div>
            </div>
          )}

          {savedServices.length > 0 && (
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px' }}>
                Saved 3-Tier Service Packages ({savedServices.length})
              </h2>
              <div className="grid-3">
                {savedServices.map((s) => (
                  <ServiceCard key={s._id} service={s} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
