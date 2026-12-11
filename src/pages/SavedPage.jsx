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
    <div className="qrs-container" style={{ padding: '40px 28px 64px' }}>
      <div style={{ marginBottom: '28px', paddingBottom: '20px', borderBottom: '1px solid var(--border-hairline)' }}>
        <div className="eyebrow" style={{ marginBottom: '6px' }}>Bookmarks</div>
        <h1 style={{ fontSize: '28px', fontWeight: 700 }}>Saved service providers & packages</h1>
      </div>

      {loading ? (
        <div className="grid-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: '260px' }} />
          ))}
        </div>
      ) : total === 0 ? (
        <div className="qrs-card" style={{ padding: '56px 24px', textAlign: 'center' }}>
          <Heart size={28} color="var(--ink-tertiary)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>
            Nothing saved yet
          </h3>
          <p style={{ color: 'var(--ink-tertiary)', fontSize: '14px', marginBottom: '20px' }}>
            Tap the heart icon on any service provider or package to bookmark them here.
          </p>
          <Link to="/explore" className="btn btn-dark">
            Explore directory
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '36px' }}>
          {savedLaborers.length > 0 && (
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>
                Service Providers ({savedLaborers.length})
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
              <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>
                Service packages ({savedServices.length})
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
