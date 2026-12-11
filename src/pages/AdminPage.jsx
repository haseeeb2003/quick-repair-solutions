import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  ArrowUpRight,
  X
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { useApp } from '../context/AppContext';
import { apiRequest, resolveMediaUrl } from '../api/client';
import ListenButton from '../components/ListenButton';

export default function AdminPage() {
  const { notify } = useApp();

  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  const [verifications, setVerifications] = useState([]);
  const [loadingVerif, setLoadingVerif] = useState(false);
  const [previewDocUrl, setPreviewDocUrl] = useState('');

  const [usersList, setUsersList] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportNotes, setReportNotes] = useState({});

  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const fetchOverview = useCallback(async () => {
    try {
      setLoadingOverview(true);
      const res = await apiRequest('/api/admin/overview');
      setOverview(res);
    } catch (err) {
      notify(err.message || 'Could not load admin overview', 'error');
    } finally {
      setLoadingOverview(false);
    }
  }, [notify]);

  const fetchVerifications = useCallback(async () => {
    try {
      setLoadingVerif(true);
      const res = await apiRequest('/api/admin/verifications');
      setVerifications(res.verifications || []);
    } catch (_err) {
      setVerifications([]);
    } finally {
      setLoadingVerif(false);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      setLoadingUsers(true);
      const params = new URLSearchParams({
        role: userRoleFilter,
        q: userSearch.trim()
      });
      const res = await apiRequest(`/api/admin/users?${params.toString()}`);
      setUsersList(res.users || []);
    } catch (_err) {
      setUsersList([]);
    } finally {
      setLoadingUsers(false);
    }
  }, [userRoleFilter, userSearch]);

  const fetchReports = useCallback(async () => {
    try {
      setLoadingReports(true);
      const res = await apiRequest('/api/admin/reports');
      setReports(res.reports || []);
    } catch (_err) {
      setReports([]);
    } finally {
      setLoadingReports(false);
    }
  }, []);

  const fetchTickets = useCallback(async () => {
    try {
      setLoadingTickets(true);
      const res = await apiRequest('/api/admin/contacts');
      setTickets(res.tickets || []);
    } catch (_err) {
      setTickets([]);
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (activeTab === 'verifications') fetchVerifications();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'reports') fetchReports();
    if (activeTab === 'tickets') fetchTickets();
  }, [activeTab, fetchReports, fetchTickets, fetchUsers, fetchVerifications]);

  const handleVerificationDecision = async (userId, action) => {
    try {
      const res = await apiRequest(`/api/admin/verifications/${userId}`, {
        method: 'PATCH',
        body: { action }
      });
      setVerifications((prev) =>
        prev.map((v) => (String(v._id) === String(userId) ? res.provider : v))
      );
      fetchOverview();
      notify(
        action === 'approve'
          ? 'Verified badge granted & +10% credibility applied.'
          : 'Verification marked for resubmission.'
      );
    } catch (err) {
      notify(err.message || 'Could not update verification', 'error');
    }
  };

  const handleUserStatusChange = async (userId, accountStatus) => {
    try {
      const res = await apiRequest(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: { accountStatus }
      });
      setUsersList((prev) =>
        prev.map((u) => (String(u._id) === String(userId) ? res.user : u))
      );
      notify(`User account status set to ${accountStatus}.`);
    } catch (err) {
      notify(err.message || 'Could not update user status', 'error');
    }
  };

  const handleResolveReport = async (reportId, status) => {
    try {
      const res = await apiRequest(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        body: {
          status,
          adminNotes: reportNotes[reportId] || ''
        }
      });
      setReports((prev) =>
        prev.map((r) => (String(r._id) === String(reportId) ? res.report : r))
      );
      fetchOverview();
      notify('Trust report resolved.');
    } catch (err) {
      notify(err.message || 'Could not resolve report', 'error');
    }
  };

  const handleTicketStatus = async (ticketId, status) => {
    try {
      const res = await apiRequest(`/api/admin/contacts/${ticketId}`, {
        method: 'PATCH',
        body: { status }
      });
      setTickets((prev) =>
        prev.map((t) => (String(t._id) === String(ticketId) ? res.ticket : t))
      );
      fetchOverview();
      notify(`Support ticket marked ${status}.`);
    } catch (err) {
      notify(err.message || 'Could not update support ticket', 'error');
    }
  };

  const k = overview?.kpis || {};
  const adminSpeech = `QuickRepair Admin Command Center. ${k.totalProviders || 0} service providers, ${
    k.verifiedProviders || 0
  } verified, ${k.totalHomeowners || 0} homeowners, ${k.totalBookings || 0} bookings, and ${
    k.totalReviews || 0
  } verified reviews. ${k.pendingVerifications || 0} pending verifications and ${
    k.openReports || 0
  } open trust reports.`;

  return (
    <div className="qrs-container" style={{ padding: '36px 24px 72px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          marginBottom: '22px'
        }}
      >
        <div>
          <div className="eyebrow" style={{ marginBottom: '6px' }}>
            <ShieldCheck size={13} color="var(--accent)" />
            <span>Executive Governance & Trust Operations</span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.65rem, 2.6vw, 2.15rem)', fontWeight: 700 }}>
            Admin Command Center
          </h1>
          <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)', marginTop: '4px' }}>
            Policy: <strong>0% Commission (Free Direct Settlement)</strong> · Personal mobile numbers strictly masked
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <ListenButton text={adminSpeech} />
          <Link to="/leaderboard" className="btn btn-secondary btn-sm">
            <span>Public Leaderboard</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      {/* 5 Editorial Navigation Tabs */}
      <div className="dash-tabs-bar" role="tablist" aria-label="Admin sections">
        {[
          { id: 'overview', label: 'Overview & Analytics' },
          {
            id: 'verifications',
            label: 'Verification Queue',
            badge: k.pendingVerifications || 0
          },
          { id: 'users', label: 'Users & Providers' },
          { id: 'reports', label: 'Trust Reports', badge: k.openReports || 0 },
          {
            id: 'tickets',
            label: 'Support Tickets',
            badge: k.openSupportTickets || 0
          }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`dash-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
          >
            <span>{tab.label}</span>
            {tab.badge > 0 && (
              <span className="nav-unread-badge">{tab.badge}</span>
            )}
          </button>
        ))}
      </div>

      {/* =========================================================
          TAB 1: OVERVIEW & RECHARTS ANALYTICS
          ========================================================= */}
      {activeTab === 'overview' && (
        <div>
          {loadingOverview && !overview ? (
            <div className="skeleton" style={{ height: '360px' }} />
          ) : (
            <>
              <div className="admin-kpi-grid">
                <div className="admin-kpi-cell">
                  <div className="dash-kpi-num">{k.totalProviders || 0}</div>
                  <div className="dash-kpi-lbl">
                    Service Providers ({k.verifiedProviders || 0} verified)
                  </div>
                </div>
                <div className="admin-kpi-cell">
                  <div className="dash-kpi-num">{k.totalHomeowners || 0}</div>
                  <div className="dash-kpi-lbl">Registered Homeowners</div>
                </div>
                <div className="admin-kpi-cell">
                  <div className="dash-kpi-num">{k.totalBookings || 0}</div>
                  <div className="dash-kpi-lbl">
                    Bookings ({k.completedBookings || 0} completed)
                  </div>
                </div>
                <div className="admin-kpi-cell">
                  <div className="dash-kpi-num">
                    {k.totalReviews || 0} · {(k.avgPlatformRating || 4.8).toFixed(2)}★
                  </div>
                  <div className="dash-kpi-lbl">Verified 4-Pillar Reviews</div>
                </div>
              </div>

              {/* Action Queues Strip */}
              <div className="grid-3" style={{ marginBottom: '26px' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('verifications')}
                  className="qrs-card"
                  style={{ padding: '20px', textAlign: 'left' }}
                >
                  <div className="eyebrow" style={{ marginBottom: '6px' }}>
                    Identity & Trade Queue
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--ink-primary)' }}>
                    {k.pendingVerifications || 0} Pending
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--accent)', fontWeight: 600, marginTop: '6px' }}>
                    Review credential photos →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('reports')}
                  className="qrs-card"
                  style={{ padding: '20px', textAlign: 'left' }}
                >
                  <div className="eyebrow" style={{ marginBottom: '6px' }}>
                    Trust & No-Show Queue
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--ink-primary)' }}>
                    {k.openReports || 0} Open
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--ink-secondary)', fontWeight: 600, marginTop: '6px' }}>
                    Investigate & resolve →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('tickets')}
                  className="qrs-card"
                  style={{ padding: '20px', textAlign: 'left' }}
                >
                  <div className="eyebrow" style={{ marginBottom: '6px' }}>
                    Support Inquiries
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--ink-primary)' }}>
                    {k.openSupportTickets || 0} Open
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--ink-secondary)', fontWeight: 600, marginTop: '6px' }}>
                    Manage help requests →
                  </div>
                </button>
              </div>

              {/* Recharts Marketplace Visualizations */}
              <div className="grid-2">
                <div className="qrs-card" style={{ padding: '24px' }}>
                  <h2 style={{ fontSize: '16.5px', fontWeight: 700, marginBottom: '4px' }}>
                    Supply & Bookings by Trade Category
                  </h2>
                  <p style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)', marginBottom: '18px' }}>
                    Active service providers vs bookings across all 9 hard-labor trades
                  </p>
                  <div style={{ width: '100%', height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={overview?.charts?.categoryAnalytics || []}
                        margin={{ top: 6, right: 10, left: -18, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECECE7" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B6B65' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#6B6B65' }} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid #DEDED8',
                            fontSize: '12.5px'
                          }}
                        />
                        <Bar dataKey="providers" name="Providers" fill="#181818" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="bookings" name="Bookings" fill="#108A00" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="qrs-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h2 style={{ fontSize: '16.5px', fontWeight: 700, marginBottom: '4px' }}>
                      Regional Coverage by City
                    </h2>
                    <p style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)', marginBottom: '18px' }}>
                      Distribution of geo-indexed service providers across Pakistan
                    </p>
                    <div style={{ width: '100%', height: 190 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={overview?.charts?.cityAnalytics || []}
                          margin={{ top: 6, right: 10, left: -18, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#ECECE7" />
                          <XAxis dataKey="city" tick={{ fontSize: 11.5, fill: '#6B6B65' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#6B6B65' }} />
                          <Tooltip
                            contentStyle={{
                              borderRadius: '10px',
                              border: '1px solid #DEDED8',
                              fontSize: '12.5px'
                            }}
                          />
                          <Bar dataKey="providers" name="Service Providers" fill="#181818" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="direct-settlement-box" style={{ marginTop: '14px' }}>
                    <ShieldCheck size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <strong style={{ color: 'var(--ink-primary)' }}>
                        Platform Commission Mode: {overview?.platformPolicy?.commissionEnabled ? 'Enabled' : 'Free (0%)'}.
                      </strong>{' '}
                      {overview?.platformPolicy?.paymentMode}. Future commission switch ready via{' '}
                      <code>PLATFORM_COMMISSION_ENABLED</code>.
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 2: IDENTITY & TRADE VERIFICATION QUEUE
          ========================================================= */}
      {activeTab === 'verifications' && (
        <div>
          {loadingVerif ? (
            <div className="skeleton" style={{ height: '240px' }} />
          ) : verifications.length === 0 ? (
            <div className="qrs-card" style={{ padding: '44px', textAlign: 'center', color: 'var(--ink-tertiary)' }}>
              No verification submissions in queue.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '14px' }}>
              {verifications.map((prov) => {
                const vStatus = prov.verification?.status || 'unsubmitted';
                const docs = prov.verification?.documentUrls || [];
                return (
                  <div
                    key={prov._id}
                    className="qrs-card"
                    style={{
                      padding: '20px 24px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '16px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: '240px', flex: 1 }}>
                      <img
                        src={resolveMediaUrl(prov.avatarUrl)}
                        alt={prov.fullName}
                        width="48"
                        height="48"
                        style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <Link
                            to={`/provider/${prov._id}`}
                            style={{ fontWeight: 700, fontSize: '15.5px', color: 'var(--ink-primary)' }}
                          >
                            {prov.fullName}
                          </Link>
                          <span className="tag-quiet" style={{ fontSize: '11.5px', fontWeight: 600 }}>
                            {vStatus.toUpperCase()}
                          </span>
                          <span style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)' }}>
                            Score: {prov.credibility?.score ?? 74}%
                          </span>
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                          {prov.profession} · {prov.area}, {prov.city}
                        </div>
                        {prov.verification?.badgeLabel && (
                          <div style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)', marginTop: '3px' }}>
                            Note: {prov.verification.badgeLabel}
                          </div>
                        )}
                      </div>
                    </div>

                    {docs.length > 0 && (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {docs.map((docUrl, idx) => (
                          <img
                            key={idx}
                            src={resolveMediaUrl(docUrl)}
                            alt="Credential document"
                            width="84"
                            height="56"
                            onClick={() => setPreviewDocUrl(resolveMediaUrl(docUrl))}
                            style={{
                              width: '84px',
                              height: '56px',
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-xs)',
                              border: '1px solid var(--border-subtle)',
                              cursor: 'zoom-in'
                            }}
                          />
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {vStatus !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => handleVerificationDecision(prov._id, 'approve')}
                          className="btn btn-primary btn-sm"
                        >
                          <CheckCircle2 size={14} />
                          <span>Approve Verified Badge</span>
                        </button>
                      )}
                      {vStatus !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => handleVerificationDecision(prov._id, 'reject')}
                          className="btn btn-secondary btn-sm"
                        >
                          <XCircle size={14} />
                          <span>Request Resubmit</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 3: USERS & SERVICE PROVIDERS MODERATION
          ========================================================= */}
      {activeTab === 'users' && (
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
            <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '380px' }}>
              <Search
                size={15}
                color="var(--ink-tertiary)"
                style={{ position: 'absolute', left: '13px', top: '14px' }}
              />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name, trade, city, or neighborhood..."
                className="form-input"
                style={{ paddingLeft: '36px', minHeight: '42px', height: '42px' }}
              />
            </div>

            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="filter-pill-select"
              style={{ height: '42px' }}
            >
              <option value="all">All Roles</option>
              <option value="provider">Service Providers</option>
              <option value="client">Homeowners</option>
            </select>
          </div>

          {loadingUsers ? (
            <div className="skeleton" style={{ height: '280px' }} />
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {usersList.map((u) => {
                const isProv = u.role === 'laborer' || u.role === 'serviceProvider';
                const isAdm = u.role === 'admin';
                return (
                  <div
                    key={u._id}
                    className="qrs-card"
                    style={{
                      padding: '16px 20px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <img
                        src={resolveMediaUrl(u.avatarUrl)}
                        alt={u.fullName}
                        width="40"
                        height="40"
                        style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '14.5px' }}>{u.fullName}</strong>
                          <span className="tag-quiet" style={{ fontSize: '11px', padding: '2px 7px' }}>
                            {isAdm ? 'Admin' : isProv ? 'Service Provider' : 'Homeowner'}
                          </span>
                          <span
                            className="tag-quiet"
                            style={{
                              fontSize: '11px',
                              padding: '2px 7px',
                              color:
                                u.accountStatus === 'suspended'
                                  ? 'var(--danger)'
                                  : 'var(--ink-secondary)'
                            }}
                          >
                            {u.accountStatus || 'active'}
                          </span>
                        </div>
                        <div style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)' }}>
                          {isProv ? `${u.profession} · ` : ''}
                          {u.area}, {u.city}
                          {isProv ? ` · ${u.credibility?.score ?? 74}% credibility` : ''}
                        </div>
                      </div>
                    </div>

                    {!isAdm && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {u.accountStatus !== 'active' && (
                          <button
                            type="button"
                            onClick={() => handleUserStatusChange(u._id, 'active')}
                            className="btn btn-secondary btn-sm"
                          >
                            Reactivate
                          </button>
                        )}
                        {u.accountStatus !== 'warning' && (
                          <button
                            type="button"
                            onClick={() => handleUserStatusChange(u._id, 'warning')}
                            className="btn btn-secondary btn-sm"
                          >
                            Warn
                          </button>
                        )}
                        {u.accountStatus !== 'suspended' && (
                          <button
                            type="button"
                            onClick={() => handleUserStatusChange(u._id, 'suspended')}
                            className="btn btn-danger btn-sm"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 4: TRUST & NO-SHOW REPORTS
          ========================================================= */}
      {activeTab === 'reports' && (
        <div>
          {loadingReports ? (
            <div className="skeleton" style={{ height: '240px' }} />
          ) : reports.length === 0 ? (
            <div className="qrs-card" style={{ padding: '44px', textAlign: 'center', color: 'var(--ink-tertiary)' }}>
              No trust reports filed.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '14px' }}>
              {reports.map((rep) => (
                <div key={rep._id} className="qrs-card" style={{ padding: '22px 24px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '10px', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <AlertTriangle size={15} color={rep.status === 'open' ? 'var(--danger)' : 'var(--ink-tertiary)'} />
                      <strong style={{ fontSize: '15px' }}>
                        {rep.reason.replace('_', ' ').toUpperCase()}
                      </strong>
                      {rep.bookingCode && (
                        <span className="tag-quiet" style={{ fontSize: '11.5px' }}>
                          Booking #{rep.bookingCode}
                        </span>
                      )}
                      <span className="tag-quiet" style={{ fontSize: '11.5px', fontWeight: 600 }}>
                        {rep.status}
                      </span>
                    </div>

                    <span style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)' }}>
                      Filed by {rep.reporter?.fullName || 'Member'} → Against{' '}
                      <strong>{rep.reportedUser?.fullName || 'Account'}</strong>
                    </span>
                  </div>

                  <p style={{ fontSize: '14px', color: 'var(--ink-secondary)', lineHeight: 1.6, marginBottom: '14px' }}>
                    {rep.description}
                  </p>

                  {rep.status === 'open' ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Admin resolution note..."
                        value={reportNotes[rep._id] || ''}
                        onChange={(e) =>
                          setReportNotes((prev) => ({ ...prev, [rep._id]: e.target.value }))
                        }
                        style={{ flex: '1 1 220px', minHeight: '38px', height: '38px', fontSize: '13px' }}
                      />
                      <button
                        type="button"
                        onClick={() => handleResolveReport(rep._id, 'dismissed')}
                        className="btn btn-secondary btn-sm"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveReport(rep._id, 'resolved_warning')}
                        className="btn btn-dark btn-sm"
                      >
                        Issue Official Warning
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveReport(rep._id, 'resolved_suspended')}
                        className="btn btn-danger btn-sm"
                      >
                        Suspend Account
                      </button>
                    </div>
                  ) : (
                    rep.adminNotes && (
                      <div style={{ fontSize: '13px', color: 'var(--ink-tertiary)' }}>
                        <strong>Resolution note:</strong> {rep.adminNotes}
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 5: SUPPORT INQUIRIES (/contact)
          ========================================================= */}
      {activeTab === 'tickets' && (
        <div>
          {loadingTickets ? (
            <div className="skeleton" style={{ height: '240px' }} />
          ) : tickets.length === 0 ? (
            <div className="qrs-card" style={{ padding: '44px', textAlign: 'center', color: 'var(--ink-tertiary)' }}>
              No support tickets submitted.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '14px' }}>
              {tickets.map((tk) => (
                <div
                  key={tk._id}
                  className="qrs-card"
                  style={{
                    padding: '20px 24px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '16px'
                  }}
                >
                  <div style={{ flex: '1 1 320px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '15px' }}>{tk.subject}</strong>
                      <span className="tag-quiet" style={{ fontSize: '11.5px' }}>
                        {tk.category}
                      </span>
                      <span className="tag-quiet" style={{ fontSize: '11.5px', fontWeight: 600 }}>
                        {tk.status}
                      </span>
                    </div>
                    <p style={{ fontSize: '13.8px', color: 'var(--ink-secondary)', lineHeight: 1.55, marginBottom: '6px' }}>
                      {tk.message}
                    </p>
                    <div style={{ fontSize: '12px', color: 'var(--ink-tertiary)' }}>
                      From: {tk.name} ({tk.roleType})
                    </div>
                  </div>

                  {tk.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() => handleTicketStatus(tk._id, 'resolved')}
                      className="btn btn-primary btn-sm"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {previewDocUrl && (
        <div className="modal-backdrop" onClick={() => setPreviewDocUrl('')}>
          <div
            style={{ position: 'relative', maxWidth: '90vw', maxHeight: '88vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewDocUrl('')}
              className="btn btn-dark btn-sm"
              style={{ position: 'absolute', top: '12px', right: '12px' }}
            >
              <X size={16} />
              <span>Close</span>
            </button>
            <img
              src={previewDocUrl}
              alt="Credential verification preview"
              style={{
                maxWidth: '90vw',
                maxHeight: '86vh',
                borderRadius: 'var(--radius-md)',
                objectFit: 'contain'
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
