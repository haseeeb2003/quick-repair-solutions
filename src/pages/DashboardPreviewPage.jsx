import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Trash2,
  MapPin,
  Settings,
  ShieldCheck,
  Heart,
  ArrowUpRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../api/client';
import ListenButton from '../components/ListenButton';

export default function DashboardPreviewPage() {
  const { user, updateProfile, trades, notify } = useApp();

  const [myServices, setMyServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newSrv, setNewSrv] = useState({
    title: '',
    category: user?.primaryTrade || 'electrical',
    description: '',
    visitPrice: user?.startingVisitFeePkr || 500,
    standardPrice: (user?.startingVisitFeePkr || 500) * 3,
    completePrice: (user?.startingVisitFeePkr || 500) * 7
  });

  const loadLaborerServices = () => {
    if (!user || user.role !== 'laborer') return;
    setLoadingServices(true);
    apiRequest(`/api/services?laborerId=${user._id}`)
      .then((res) => setMyServices(res.services || []))
      .catch(() => {})
      .finally(() => setLoadingServices(false));
  };

  useEffect(() => {
    loadLaborerServices();
  }, [user?._id]);

  const handleCreateService = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/services', {
        method: 'POST',
        body: {
          title: newSrv.title,
          category: newSrv.category,
          subSkills: user.skills || [],
          description: newSrv.description,
          packages: [
            {
              tierKey: 'visit_diagnosis',
              tierName: 'Visit & Fault Diagnosis',
              description: 'Doorstep inspection and direct labor quote.',
              estimatedPricePkr: Number(newSrv.visitPrice),
              estimatedDuration: '45 mins',
              includedItems: ['Doorstep Visit', 'Fault Check']
            },
            {
              tierKey: 'standard_repair',
              tierName: 'Standard Repair Job',
              description: 'Complete standard repair workmanship.',
              estimatedPricePkr: Number(newSrv.standardPrice),
              estimatedDuration: '1 - 3 hours',
              includedItems: ['Complete Repair', 'Testing']
            },
            {
              tierKey: 'complete_overhaul',
              tierName: 'Full Day / Major Installation',
              description: 'Full fitting or major renovation package.',
              estimatedPricePkr: Number(newSrv.completePrice),
              estimatedDuration: '4 - 7 hours',
              includedItems: ['Major Installation', 'Clean Handover']
            }
          ]
        }
      });
      notify('Service package published.');
      setShowNewModal(false);
      setNewSrv({ ...newSrv, title: '', description: '' });
      loadLaborerServices();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteService = async (srvId) => {
    try {
      await apiRequest(`/api/services/${srvId}`, { method: 'DELETE' });
      notify('Service package removed.');
      loadLaborerServices();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleToggleAvailable = async () => {
    const next = !user.isAvailableNow;
    await updateProfile({ isAvailableNow: next });
    notify(next ? 'Status: Available now' : 'Status: Busy');
  };

  if (!user) return null;

  return (
    <div className="qrs-container" style={{ padding: '40px 28px 72px' }}>
      {/* Clean Editorial Workspace Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '20px',
          paddingBottom: '28px',
          marginBottom: '32px',
          borderBottom: '1px solid var(--border-hairline)'
        }}
      >
        <div>
          <div className="eyebrow" style={{ marginBottom: '6px' }}>
            {user.role === 'laborer'
              ? 'Craftsman Workspace'
              : user.role === 'admin'
                ? 'Administration'
                : 'Homeowner Workspace'}{' '}
            · {user.area}, {user.city}
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 700 }}>{user.fullName}</h1>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <ListenButton
            text={
              user.role === 'laborer'
                ? `Welcome ${user.fullName}. Keep your availability turned on during working hours to surface at the top of nearby searches.`
                : `Welcome ${user.fullName}. Browse nearby craftsmen or manage your saved favorites.`
            }
          />

          {user.role === 'laborer' && (
            <button
              type="button"
              onClick={handleToggleAvailable}
              className={`btn ${user.isAvailableNow ? 'btn-primary' : 'btn-secondary'}`}
            >
              <span className={`live-dot ${user.isAvailableNow ? '' : 'offline'}`} style={user.isAvailableNow ? { background: '#fff' } : undefined} />
              <span>{user.isAvailableNow ? 'Available for work' : 'Currently busy'}</span>
            </button>
          )}

          <Link to="/settings/profile" className="btn btn-secondary btn-sm">
            <Settings size={14} />
            <span>Profile & pin</span>
          </Link>
        </div>
      </div>

      {user.role === 'laborer' ? (
        <div style={{ display: 'grid', gap: '32px' }}>
          <div className="profile-cred-ledger" style={{ margin: 0 }}>
            <div className="profile-cred-cell">
              <div className="profile-cred-num">{user.credibility?.score ?? 74}%</div>
              <div className="profile-cred-lbl">Credibility ({user.credibility?.tier || 'New Worker'})</div>
            </div>
            <div className="profile-cred-cell">
              <div className="profile-cred-num">{user.credibility?.completedJobs || 0}</div>
              <div className="profile-cred-lbl">Completed jobs</div>
            </div>
            <div className="profile-cred-cell">
              <div className="profile-cred-num">{user.credibility?.onTimeRate ?? 100}%</div>
              <div className="profile-cred-lbl">On-time rate</div>
            </div>
            <div className="profile-cred-cell">
              <div className="profile-cred-num">{user.serviceRadiusKm || 12} km</div>
              <div className="profile-cred-lbl">
                <Link to={`/ustad/${user._id}`} style={{ color: 'var(--accent)', fontWeight: 600 }}>
                  View public profile →
                </Link>
              </div>
            </div>
          </div>

          {/* Live Services Manager */}
          <div className="qrs-card" style={{ padding: '28px' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '20px'
              }}
            >
              <div>
                <h2 style={{ fontSize: '19px', fontWeight: 700 }}>
                  Published service packages ({myServices.length})
                </h2>
                <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
                  Visible to households searching around {user.area}, {user.city}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="btn btn-dark btn-sm"
              >
                <Plus size={15} />
                <span>New package</span>
              </button>
            </div>

            {loadingServices ? (
              <div className="skeleton" style={{ height: '100px' }} />
            ) : myServices.length === 0 ? (
              <p style={{ color: 'var(--ink-tertiary)', fontSize: '14px' }}>
                No packages published yet. Create your first 3-tier service package above.
              </p>
            ) : (
              <div>
                {myServices.map((srv, idx) => (
                  <div
                    key={srv._id}
                    style={{
                      padding: '16px 0',
                      borderTop: idx === 0 ? '1px solid var(--border-hairline)' : 'none',
                      borderBottom: '1px solid var(--border-hairline)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px'
                    }}
                  >
                    <div>
                      <Link
                        to={`/services/${srv._id}`}
                        style={{ fontWeight: 600, fontSize: '15.5px', color: 'var(--ink-primary)' }}
                      >
                        {srv.title}
                      </Link>
                      <div style={{ fontSize: '13px', color: 'var(--ink-tertiary)', marginTop: '3px' }}>
                        From PKR {srv.startingPricePkr} · {srv.packages?.length || 3} scope tiers ·{' '}
                        {srv.area}, {srv.city}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <Link to={`/services/${srv._id}`} className="btn btn-secondary btn-sm">
                        <span>Preview</span>
                        <ArrowUpRight size={13} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(srv._id)}
                        className="btn btn-danger btn-sm"
                        aria-label="Delete package"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid-3">
          <div className="qrs-card" style={{ padding: '26px' }}>
            <MapPin size={22} color="var(--accent)" />
            <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '12px 0 6px' }}>
              Proximity directory
            </h3>
            <p style={{ fontSize: '13.8px', color: 'var(--ink-tertiary)', marginBottom: '18px' }}>
              Browse verified electricians, plumbers, AC technicians, and carpenters on the live map.
            </p>
            <Link to="/explore" className="btn btn-dark btn-sm">
              Explore craftsmen
            </Link>
          </div>

          <div className="qrs-card" style={{ padding: '26px' }}>
            <Heart size={22} color="var(--accent)" />
            <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '12px 0 6px' }}>
              Saved favorites ({(user.savedLaborers?.length || 0) + (user.savedServices?.length || 0)})
            </h3>
            <p style={{ fontSize: '13.8px', color: 'var(--ink-tertiary)', marginBottom: '18px' }}>
              Keep reliable neighborhood craftsmen saved for instant contact whenever needed.
            </p>
            <Link to="/saved" className="btn btn-secondary btn-sm">
              Open saved list
            </Link>
          </div>

          <div className="qrs-card" style={{ padding: '26px' }}>
            <ShieldCheck size={22} color="var(--accent)" />
            <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '12px 0 6px' }}>
              Direct settlement
            </h3>
            <p style={{ fontSize: '13.8px', color: 'var(--ink-tertiary)', marginBottom: '18px' }}>
              Zero online payment walls or commissions. Settle directly after inspecting completed work.
            </p>
            <Link to="/trust-safety" className="btn btn-secondary btn-sm">
              Safety standards
            </Link>
          </div>
        </div>
      )}

      {showNewModal && (
        <div className="modal-backdrop" onClick={() => setShowNewModal(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '16px' }}>
              New 3-tier service package
            </h3>
            <form onSubmit={handleCreateService} style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label className="form-label">Package title</label>
                <input
                  className="form-input"
                  required
                  value={newSrv.title}
                  onChange={(e) => setNewSrv({ ...newSrv, title: e.target.value })}
                  placeholder="Complete UPS, Breaker Panel & House Wiring Repair"
                />
              </div>
              <div>
                <label className="form-label">Trade</label>
                <select
                  className="form-select"
                  value={newSrv.category}
                  onChange={(e) => setNewSrv({ ...newSrv, category: e.target.value })}
                >
                  {trades.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Scope description</label>
                <textarea
                  className="form-textarea"
                  required
                  value={newSrv.description}
                  onChange={(e) => setNewSrv({ ...newSrv, description: e.target.value })}
                  placeholder="Describe what you inspect, repair, and test..."
                />
              </div>
              <div className="grid-3">
                <div>
                  <label className="form-label">Visit (PKR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={newSrv.visitPrice}
                    onChange={(e) => setNewSrv({ ...newSrv, visitPrice: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">Standard (PKR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={newSrv.standardPrice}
                    onChange={(e) => setNewSrv({ ...newSrv, standardPrice: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">Complete (PKR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={newSrv.completePrice}
                    onChange={(e) => setNewSrv({ ...newSrv, completePrice: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowNewModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
