import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Plus,
  Trash2,
  Eye,
  Award,
  MapPin,
  Settings,
  ShieldCheck,
  Heart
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
      notify('New 3-tier service published live on map & search!');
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
      notify('Service listing removed.');
      loadLaborerServices();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleToggleAvailable = async () => {
    const next = !user.isAvailableNow;
    await updateProfile({ isAvailableNow: next });
    notify(next ? 'You are now Available Now!' : 'Status set to Busy.');
  };

  if (!user) return null;

  return (
    <div className="qrs-container" style={{ padding: '28px 20px 56px' }}>
      {/* Top Role Workspace Banner */}
      <div
        className="qrs-card"
        style={{
          padding: '24px',
          marginBottom: '22px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
            <span className="badge badge-green">
              {user.role === 'laborer'
                ? 'Skilled Ustad Workspace'
                : user.role === 'admin'
                  ? 'Platform Admin Workspace'
                  : 'Homeowner Workspace'}
            </span>
            <span className="badge badge-neutral">
              <MapPin size={12} /> {user.area}, {user.city}
            </span>
          </div>
          <h1 style={{ fontSize: '25px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
            Welcome, {user.fullName}
          </h1>
          <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)' }}>
            100% Free Platform • Direct Settlement on Site • Zero Commission Deducted
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <ListenButton
            text={
              user.role === 'laborer'
                ? `Welcome ${user.fullName}. Keep your green Available button turned on during work hours so nearby houses see your profile first.`
                : `Welcome ${user.fullName}. Explore nearby verified Ustads on the map or view your saved craftsmen.`
            }
          />

          {user.role === 'laborer' && (
            <button
              type="button"
              onClick={handleToggleAvailable}
              className={`btn btn-lg ${user.isAvailableNow ? 'btn-primary' : 'btn-ghost'}`}
            >
              <CheckCircle2 size={18} />
              <span>
                {user.isAvailableNow ? '🟢 I Am Available for Work' : '🔴 Busy (Tap to Go Online)'}
              </span>
            </button>
          )}

          <Link to="/settings/profile" className="btn btn-outline btn-sm">
            <Settings size={15} />
            <span>Edit Profile & GPS Pin</span>
          </Link>
        </div>
      </div>

      {/* LABORER WORKSPACE */}
      {user.role === 'laborer' && (
        <div style={{ display: 'grid', gap: '22px' }}>
          <div className="grid-3">
            <div className="qrs-card" style={{ padding: '20px' }}>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--qrs-muted)' }}>
                ACCOUNT CREDIBILITY
              </div>
              <div style={{ fontSize: '30px', fontWeight: 800, color: 'var(--qrs-green)', margin: '4px 0' }}>
                {user.credibility?.score ?? 74}%
              </div>
              <span className="badge badge-gold">
                <Award size={12} /> {user.credibility?.tier || 'New Worker'}
              </span>
            </div>

            <div className="qrs-card" style={{ padding: '20px' }}>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--qrs-muted)' }}>
                COMPLETED VERIFIED JOBS
              </div>
              <div style={{ fontSize: '30px', fontWeight: 800, color: 'var(--qrs-ink)', margin: '4px 0' }}>
                {user.credibility?.completedJobs || 0}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--qrs-muted)' }}>
                On-Time Arrival: {user.credibility?.onTimeRate ?? 100}%
              </div>
            </div>

            <div className="qrs-card" style={{ padding: '20px' }}>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--qrs-muted)' }}>
                PUBLIC PROFILE & VISIBILITY
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--qrs-ink)', margin: '8px 0 12px' }}>
                {user.serviceRadiusKm || 12} km around {user.area}
              </div>
              <Link to={`/ustad/${user._id}`} className="btn btn-outline btn-sm">
                <Eye size={14} /> View My Public Profile
              </Link>
            </div>
          </div>

          {/* Live MongoDB Services Manager */}
          <div className="qrs-card" style={{ padding: '24px' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '18px'
              }}
            >
              <div>
                <h2 style={{ fontSize: '19px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
                  My Live Hard-Labor Service Packages ({myServices.length})
                </h2>
                <p style={{ fontSize: '13.5px', color: 'var(--qrs-muted)' }}>
                  Every service below is live in MongoDB and searchable by nearby households.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="btn btn-primary btn-sm"
              >
                <Plus size={16} />
                <span>Add New Service Package</span>
              </button>
            </div>

            {loadingServices ? (
              <div className="skeleton" style={{ height: '120px' }} />
            ) : myServices.length === 0 ? (
              <p style={{ color: 'var(--qrs-muted)' }}>
                No services published yet. Click "Add New Service Package" to appear in Service
                searches!
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                {myServices.map((srv) => (
                  <div
                    key={srv._id}
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      border: '1px solid var(--qrs-border-light)',
                      background: 'var(--qrs-bg)',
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
                        style={{ fontWeight: 700, fontSize: '15.5px', color: 'var(--qrs-ink)' }}
                      >
                        {srv.title}
                      </Link>
                      <div style={{ fontSize: '13px', color: 'var(--qrs-muted)', marginTop: '3px' }}>
                        Starting Visit: <strong>PKR {srv.startingPricePkr}</strong> •{' '}
                        {srv.packages?.length || 3} Scope Tiers • {srv.area}, {srv.city}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <Link to={`/services/${srv._id}`} className="btn btn-ghost btn-sm">
                        <Eye size={14} /> View
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(srv._id)}
                        className="btn btn-danger btn-sm"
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
      )}

      {/* CLIENT OR ADMIN WORKSPACE */}
      {user.role !== 'laborer' && (
        <div className="grid-3">
          <div className="qrs-card" style={{ padding: '24px' }}>
            <MapPin size={24} color="var(--qrs-green)" />
            <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '10px 0 6px' }}>
              Find Closest Skilled Ustads
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--qrs-muted)', marginBottom: '16px' }}>
              Browse verified Electricians, Plumbers, AC Technicians, and Carpenters on the live
              proximity map.
            </p>
            <Link to="/explore" className="btn btn-primary btn-sm">
              Open Proximity Explorer
            </Link>
          </div>

          <div className="qrs-card" style={{ padding: '24px' }}>
            <Heart size={24} color="var(--qrs-green)" />
            <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '10px 0 6px' }}>
              Saved Ustads ({(user.savedLaborers?.length || 0) + (user.savedServices?.length || 0)})
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--qrs-muted)', marginBottom: '16px' }}>
              Quickly reach your bookmarked neighborhood craftsmen anytime an emergency arises.
            </p>
            <Link to="/saved" className="btn btn-outline btn-sm">
              View Saved List
            </Link>
          </div>

          <div className="qrs-card" style={{ padding: '24px' }}>
            <ShieldCheck size={24} color="var(--qrs-green)" />
            <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '10px 0 6px' }}>
              Direct Settlement Guarantee
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--qrs-muted)', marginBottom: '16px' }}>
              QRS never asks for your card or holds money. Settle labor directly after your repair
              is completed.
            </p>
            <Link to="/trust-safety" className="btn btn-ghost btn-sm">
              Safety Guidelines
            </Link>
          </div>
        </div>
      )}

      {/* Modal to Add New 3-Tier Hard-Labor Service */}
      {showNewModal && (
        <div className="modal-backdrop" onClick={() => setShowNewModal(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '19px', fontWeight: 800, marginBottom: '14px' }}>
              Publish New 3-Tier Hard-Labor Service
            </h3>
            <form onSubmit={handleCreateService} style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label className="form-label">Service Title *</label>
                <input
                  className="form-input"
                  required
                  value={newSrv.title}
                  onChange={(e) => setNewSrv({ ...newSrv, title: e.target.value })}
                  placeholder="e.g. Complete UPS, Breaker Panel & House Wiring Repair"
                />
              </div>

              <div>
                <label className="form-label">Trade Category</label>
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
                <label className="form-label">Work Scope Description *</label>
                <textarea
                  className="form-textarea"
                  required
                  value={newSrv.description}
                  onChange={(e) => setNewSrv({ ...newSrv, description: e.target.value })}
                  placeholder="Describe what you inspect, repair, and bring with you..."
                />
              </div>

              <div className="grid-3">
                <div>
                  <label className="form-label">Visit Tier (PKR)</label>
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

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Publish Live
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
