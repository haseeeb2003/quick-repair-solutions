import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Calendar,
  Clock,
  MessageSquare,
  PhoneCall,
  Mic,
  ShieldCheck,
  Navigation,
  X,
  Plus,
  Heart,
  ArrowUpRight,
  Upload
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useRealtime } from '../context/RealtimeContext';
import { apiRequest, resolveMediaUrl, uploadMediaFile } from '../api/client';
import ListenButton from '../components/ListenButton';
import AudioWavePlayer from '../components/AudioWavePlayer';
import VoiceRecorder from '../components/VoiceRecorder';
import ProximityMap from '../components/ProximityMap';
import UstadCard from '../components/UstadCard';
import ServiceCard from '../components/ServiceCard';

const TIME_WINDOWS = [
  { id: 'Morning (9 AM – 12 PM)', title: 'Morning', hours: '9:00 AM – 12:00 PM' },
  { id: 'Afternoon (12 PM – 4 PM)', title: 'Afternoon', hours: '12:00 PM – 4:00 PM' },
  { id: 'Evening (4 PM – 8 PM)', title: 'Evening', hours: '4:00 PM – 8:00 PM' }
];

const ETA_CHIPS = [
  { label: '15 min', mins: 15 },
  { label: '30 min', mins: 30 },
  { label: '45 min', mins: 45 },
  { label: '1 hr', mins: 60 }
];

const STATUS_META = {
  requested: { label: 'Awaiting Confirmation', tone: 'pending' },
  accepted: { label: 'Confirmed', tone: 'active' },
  en_route: { label: 'On the Way', tone: 'active' },
  in_progress: { label: 'Work in Progress', tone: 'active' },
  work_done: { label: 'Awaiting Sign-off', tone: 'pending' },
  completed: { label: 'Completed', tone: 'done' },
  cancelled: { label: 'Cancelled', tone: 'muted' },
  declined: { label: 'Declined', tone: 'muted' }
};

function formatReadableDate(isoStr) {
  if (!isoStr) return '';
  const parts = String(isoStr).split('-').map(Number);
  if (parts.length !== 3 || Number.isNaN(parts[0])) return isoStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function addDaysIso(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getProgressStepState(status) {
  // Returns array of 4 states ('done' | 'current' | '') and dynamic step 3 label
  const step3Label =
    status === 'in_progress'
      ? 'In Progress'
      : status === 'work_done'
        ? 'Work Done'
        : 'On the Way';

  if (status === 'requested') {
    return { states: ['current', '', '', ''], step3Label };
  }
  if (status === 'accepted') {
    return { states: ['done', 'current', '', ''], step3Label };
  }
  if (status === 'en_route' || status === 'in_progress' || status === 'work_done') {
    return { states: ['done', 'done', 'current', ''], step3Label };
  }
  if (status === 'completed') {
    return { states: ['done', 'done', 'done', 'current'], step3Label: 'On the Way' };
  }
  return { states: ['', '', '', ''], step3Label };
}

export default function DashboardPage() {
  const { id: routeBookingId } = useParams();
  const [searchParams] = useSearchParams();
  const highlightId = routeBookingId || searchParams.get('highlight') || '';

  const { user, updateProfile, trades, locations, notify } = useApp();
  const { socket, openConversationWith } = useRealtime();

  const isProvider = user?.role === 'laborer' || user?.role === 'serviceProvider';
  const isAdmin = user?.role === 'admin';

  const [activeTab, setActiveTab] = useState('bookings');
  const [statusFilter, setStatusFilter] = useState('all');

  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [etaPickerBookingId, setEtaPickerBookingId] = useState('');

  // Modals / Drawers
  const [commBooking, setCommBooking] = useState(null);
  const [rescheduleBooking, setRescheduleBooking] = useState(null);
  const [reschedDate, setReschedDate] = useState(addDaysIso(1));
  const [reschedSlot, setReschedSlot] = useState(TIME_WINDOWS[0].id);
  const [cancelBookingTarget, setCancelBookingTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // Saved Tab Data (Homeowner)
  const [savedLaborers, setSavedLaborers] = useState([]);
  const [savedServices, setSavedServices] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // My Packages Tab Data (Service Provider)
  const [myServices, setMyServices] = useState([]);
  const [loadingMyServices, setLoadingMyServices] = useState(false);
  const [newPkgModalOpen, setNewPkgModalOpen] = useState(false);
  const [newPkgForm, setNewPkgForm] = useState({
    title: '',
    description: '',
    visitPrice: user?.startingVisitFeePkr || 500,
    standardPrice: (user?.startingVisitFeePkr || 500) * 3,
    majorPrice: (user?.startingVisitFeePkr || 500) * 7
  });
  const [creatingPkg, setCreatingPkg] = useState(false);

  // Inline Profile & Coverage Form
  const userCoords = user?.location?.coordinates || [67.0924, 24.9207];
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    addressLine: user?.addressLine || '',
    avatarUrl: user?.avatarUrl || '/brand/default-avatar.svg',
    primaryTrade: user?.primaryTrade || 'electrical',
    profession: user?.profession || '',
    skills: (user?.skills || []).join(', '),
    bio: user?.bio || '',
    voiceBioUrl: user?.voiceBioUrl || '',
    startingVisitFeePkr: user?.startingVisitFeePkr || 500,
    serviceRadiusKm: user?.serviceRadiusKm || 12,
    city: user?.city || 'Karachi',
    area: user?.area || 'Gulshan-e-Iqbal',
    lng: userCoords[0],
    lat: userCoords[1]
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const loadBookings = useCallback(async () => {
    try {
      setLoadingBookings(true);
      const res = await apiRequest('/api/bookings');
      const list = res.bookings || [];
      setBookings(list);
      if (routeBookingId) {
        const found = list.find((b) => String(b._id) === String(routeBookingId));
        if (found) setCommBooking(found);
      }
    } catch (err) {
      notify(err.message || 'Could not load bookings', 'error');
    } finally {
      setLoadingBookings(false);
    }
  }, [notify, routeBookingId]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  // Live-sync ETA & status updates dispatched from /messages
  useEffect(() => {
    if (!socket) return;
    const handleEtaSync = ({ bookingId, activeEta, bookingStatus }) => {
      if (!bookingId) return;
      setBookings((prev) =>
        prev.map((b) => {
          if (String(b._id) !== String(bookingId)) return b;
          return {
            ...b,
            etaMinutes: activeEta?.minutes ?? b.etaMinutes,
            expectedArrivalAt: activeEta?.expectedArrivalAt ?? b.expectedArrivalAt,
            status: bookingStatus || b.status
          };
        })
      );
    };
    socket.on('eta:updated', handleEtaSync);
    return () => socket.off('eta:updated', handleEtaSync);
  }, [socket]);

  useEffect(() => {
    if (activeTab === 'saved' && !isProvider) {
      setLoadingSaved(true);
      apiRequest('/api/saved')
        .then((res) => {
          setSavedLaborers(res.savedLaborers || []);
          setSavedServices(res.savedServices || []);
        })
        .catch(() => {})
        .finally(() => setLoadingSaved(false));
    }
    if (activeTab === 'packages' && isProvider && user?._id) {
      setLoadingMyServices(true);
      apiRequest(`/api/services?laborerId=${user._id}&radiusKm=all`)
        .then((res) => setMyServices(res.services || []))
        .catch(() => setMyServices([]))
        .finally(() => setLoadingMyServices(false));
    }
  }, [activeTab, isProvider, user?._id, user?.savedLaborers?.length, user?.savedServices?.length]);

  // KPI Counts
  const kpis = useMemo(() => {
    const pending = bookings.filter((b) =>
      isProvider ? b.status === 'requested' : b.status === 'requested' || b.status === 'work_done'
    ).length;
    const active = bookings.filter((b) =>
      ['accepted', 'en_route', 'in_progress', 'work_done'].includes(b.status)
    ).length;
    const completed = bookings.filter((b) => b.status === 'completed').length;
    return { pending, active, completed };
  }, [bookings, isProvider]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'all') return bookings;
    if (statusFilter === 'active') {
      return bookings.filter((b) =>
        ['accepted', 'en_route', 'in_progress', 'work_done'].includes(b.status)
      );
    }
    if (statusFilter === 'pending') {
      return bookings.filter((b) => b.status === 'requested');
    }
    if (statusFilter === 'completed') {
      return bookings.filter((b) => b.status === 'completed');
    }
    if (statusFilter === 'cancelled') {
      return bookings.filter((b) => ['cancelled', 'declined'].includes(b.status));
    }
    return bookings;
  }, [bookings, statusFilter]);

  const handleToggleAvailability = async () => {
    try {
      const next = !user.isAvailableNow;
      await updateProfile({ isAvailableNow: next });
      notify(
        next
          ? 'You are now marked Available for nearby bookings.'
          : 'You are now marked Currently Busy.'
      );
    } catch (err) {
      notify(err.message || 'Could not update availability', 'error');
    }
  };

  const runBookingTransition = async (bookingId, payload, successMsg) => {
    try {
      setUpdatingId(bookingId);
      const res = await apiRequest(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: payload
      });
      const updated = res.booking;
      setBookings((prev) =>
        prev.map((item) => (String(item._id) === String(updated._id) ? updated : item))
      );
      if (commBooking && String(commBooking._id) === String(updated._id)) {
        setCommBooking(updated);
      }
      setEtaPickerBookingId('');
      if (successMsg) notify(successMsg);
      return updated;
    } catch (err) {
      notify(err.message || 'Could not update booking', 'error');
      return null;
    } finally {
      setUpdatingId('');
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleBooking) return;
    const ok = await runBookingTransition(
      rescheduleBooking._id,
      {
        action: 'reschedule',
        scheduledDate: reschedDate,
        timeSlot: reschedSlot
      },
      `Booking #${rescheduleBooking.bookingCode} rescheduled to ${formatReadableDate(reschedDate)}.`
    );
    if (ok) setRescheduleBooking(null);
  };

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    if (!cancelBookingTarget) return;
    const ok = await runBookingTransition(
      cancelBookingTarget._id,
      {
        action: 'cancel',
        cancelReason: cancelReason.trim() || 'Schedule changed'
      },
      `Booking #${cancelBookingTarget.bookingCode} cancelled.`
    );
    if (ok) {
      setCancelBookingTarget(null);
      setCancelReason('');
    }
  };

  const handleCreatePackage = async (e) => {
    e.preventDefault();
    if (!newPkgForm.title.trim() || !newPkgForm.description.trim()) return;
    try {
      setCreatingPkg(true);
      const res = await apiRequest('/api/services', {
        method: 'POST',
        body: {
          title: newPkgForm.title.trim(),
          description: newPkgForm.description.trim(),
          category: user.primaryTrade || 'electrical',
          subSkills: user.skills || [],
          packages: [
            {
              tierKey: 'visit_diagnosis',
              tierName: 'Visit & Fault Diagnosis',
              description: 'Doorstep inspection and direct labor estimate.',
              estimatedPricePkr: Number(newPkgForm.visitPrice) || 500,
              estimatedDuration: '30 – 60 mins',
              includedItems: ['Doorstep Visit', 'Fault Inspection']
            },
            {
              tierKey: 'standard_repair',
              tierName: 'Standard Repair Job',
              description: 'Complete standard repair job with full testing.',
              estimatedPricePkr: Number(newPkgForm.standardPrice) || 1500,
              estimatedDuration: '1.5 – 3 hours',
              includedItems: ['Complete Repair', 'Safety Testing']
            },
            {
              tierKey: 'complete_overhaul',
              tierName: 'Full Installation / Major Work',
              description: 'Comprehensive multi-point fitting or full-day work.',
              estimatedPricePkr: Number(newPkgForm.majorPrice) || 3500,
              estimatedDuration: '4 – 7 hours',
              includedItems: ['Multi-Point Work', 'Clean Handover']
            }
          ]
        }
      });
      setMyServices((prev) => [res.service, ...prev]);
      setNewPkgModalOpen(false);
      setNewPkgForm({
        title: '',
        description: '',
        visitPrice: user?.startingVisitFeePkr || 500,
        standardPrice: (user?.startingVisitFeePkr || 500) * 3,
        majorPrice: (user?.startingVisitFeePkr || 500) * 7
      });
      notify('New service package published.');
    } catch (err) {
      notify(err.message || 'Could not create package', 'error');
    } finally {
      setCreatingPkg(false);
    }
  };

  const profileCityObj =
    locations.find((c) => c.city === profileForm.city) || locations[0] || null;

  const handleProfileCityChange = (nextCity) => {
    const found = locations.find((c) => c.city === nextCity);
    const firstArea = found?.areas?.[0];
    setProfileForm((prev) => ({
      ...prev,
      city: nextCity,
      area: firstArea ? firstArea.name : prev.area,
      lng: firstArea ? firstArea.coords[0] : prev.lng,
      lat: firstArea ? firstArea.coords[1] : prev.lat
    }));
  };

  const handleProfileAreaChange = (nextArea) => {
    const found = profileCityObj?.areas?.find((a) => a.name === nextArea);
    setProfileForm((prev) => ({
      ...prev,
      area: nextArea,
      ...(found ? { lng: found.coords[0], lat: found.coords[1] } : {})
    }));
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const res = await uploadMediaFile('image', file, file.name);
      setProfileForm((prev) => ({ ...prev, avatarUrl: res.url }));
      notify('Portrait uploaded — click Save Profile to apply.');
    } catch (err) {
      notify(err.message || 'Upload failed', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await updateProfile({
        fullName: profileForm.fullName,
        addressLine: profileForm.addressLine,
        avatarUrl: profileForm.avatarUrl,
        city: profileForm.city,
        area: profileForm.area,
        coordinates: [profileForm.lng, profileForm.lat],
        ...(isProvider && {
          primaryTrade: profileForm.primaryTrade,
          profession: profileForm.profession,
          skills: profileForm.skills,
          bio: profileForm.bio,
          voiceBioUrl: profileForm.voiceBioUrl,
          startingVisitFeePkr: Number(profileForm.startingVisitFeePkr),
          serviceRadiusKm: Number(profileForm.serviceRadiusKm)
        })
      });
      notify('Workspace profile & location updated.');
    } catch (err) {
      notify(err.message || 'Could not update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const headerSpeechText = isProvider
    ? `Service Provider Workspace for ${user?.fullName}. You are currently ${
        user?.isAvailableNow ? 'Available for Work' : 'Marked Busy'
      }. You have ${kpis.pending} incoming booking requests awaiting confirmation, ${
        kpis.active
      } active bookings, and ${kpis.completed} completed visits.`
    : `Homeowner Workspace for ${user?.fullName}. You have ${kpis.pending} bookings awaiting action, ${kpis.active} active or scheduled visits, and ${kpis.completed} completed visits.`;

  return (
    <div className="qrs-container" style={{ padding: '36px 24px 72px' }}>
      {/* Executive Header */}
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
            <span className="eyebrow-dot" />
            <span>
              {isAdmin
                ? 'Platform Operations Workspace'
                : isProvider
                  ? 'Service Provider Workspace'
                  : 'Homeowner Workspace'}
            </span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.6rem, 2.5vw, 2.05rem)', fontWeight: 700 }}>
            {user?.fullName}
          </h1>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              marginTop: '4px',
              fontSize: '13.5px',
              color: 'var(--ink-tertiary)'
            }}
          >
            <MapPin size={14} color="var(--accent)" />
            <span>
              {user?.area}, {user?.city}
            </span>
            {isProvider && user?.credibility?.score && (
              <>
                <span>·</span>
                <strong style={{ color: 'var(--ink-primary)', fontWeight: 600 }}>
                  {user.credibility.score}% Credibility
                </strong>
              </>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <ListenButton text={headerSpeechText} />

          {isProvider ? (
            <button
              type="button"
              onClick={handleToggleAvailability}
              className={`btn ${user?.isAvailableNow ? 'btn-primary' : 'btn-secondary'}`}
              style={{ minHeight: '42px' }}
            >
              <span
                className={`live-dot ${user?.isAvailableNow ? '' : 'offline'}`}
                style={{
                  background: user?.isAvailableNow ? '#ffffff' : '#9c9c94'
                }}
              />
              <span>
                {user?.isAvailableNow ? 'Available for Work' : 'Currently Busy'}
              </span>
            </button>
          ) : (
            <Link to="/explore" className="btn btn-primary" style={{ minHeight: '42px' }}>
              <span>Find Service Providers</span>
              <ArrowUpRight size={15} />
            </Link>
          )}
        </div>
      </div>

      {/* Role Navigation Underline Tabs */}
      <div className="dash-tabs-bar" role="tablist" aria-label="Workspace sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bookings'}
          onClick={() => setActiveTab('bookings')}
          className={`dash-tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
        >
          <span>{isProvider ? 'Incoming & Active Bookings' : 'My Bookings'}</span>
          {bookings.length > 0 && (
            <span className="tag-quiet" style={{ padding: '2px 8px', fontSize: '11.5px' }}>
              {bookings.length}
            </span>
          )}
        </button>

        {isProvider ? (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'packages'}
            onClick={() => setActiveTab('packages')}
            className={`dash-tab-btn ${activeTab === 'packages' ? 'active' : ''}`}
          >
            <span>My Service Packages</span>
          </button>
        ) : (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'saved'}
            onClick={() => setActiveTab('saved')}
            className={`dash-tab-btn ${activeTab === 'saved' ? 'active' : ''}`}
          >
            <span>Saved Providers</span>
          </button>
        )}

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          onClick={() => setActiveTab('profile')}
          className={`dash-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
        >
          <span>{isProvider ? 'Profile & Coverage Pin' : 'Profile & Address'}</span>
        </button>
      </div>

      {/* =========================================================
          TAB 1: BOOKINGS MANAGEMENT
          ========================================================= */}
      {activeTab === 'bookings' && (
        <div>
          {/* 3-Column Architectural KPI Ledger */}
          <div className="dash-kpi-ledger">
            <div className="dash-kpi-cell">
              <div className="dash-kpi-num">{kpis.pending}</div>
              <div className="dash-kpi-lbl">Pending Action</div>
            </div>
            <div className="dash-kpi-cell">
              <div className="dash-kpi-num">{kpis.active}</div>
              <div className="dash-kpi-lbl">Active / Scheduled</div>
            </div>
            <div className="dash-kpi-cell">
              <div className="dash-kpi-num">
                {isProvider
                  ? Math.max(kpis.completed, user?.credibility?.completedJobs || 0)
                  : kpis.completed}
              </div>
              <div className="dash-kpi-lbl">Completed Visits</div>
            </div>
          </div>

          {/* Simple Status Filter Pills */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '22px'
            }}
          >
            {[
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'pending', label: 'Pending' },
              { id: 'completed', label: 'Completed' },
              { id: 'cancelled', label: 'Cancelled' }
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`filter-chip-toggle ${statusFilter === pill.id ? 'active' : ''}`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {loadingBookings ? (
            <div style={{ display: 'grid', gap: '16px' }}>
              {[1, 2].map((n) => (
                <div key={n} className="skeleton" style={{ height: '240px' }} />
              ))}
            </div>
          ) : filteredBookings.length === 0 ? (
            <div
              className="qrs-card"
              style={{ padding: '52px 24px', textAlign: 'center' }}
            >
              <Calendar
                size={28}
                color="var(--ink-tertiary)"
                style={{ margin: '0 auto 12px' }}
              />
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>
                No bookings in this view
              </h3>
              <p
                style={{
                  fontSize: '14px',
                  color: 'var(--ink-tertiary)',
                  maxWidth: '420px',
                  margin: '0 auto 20px'
                }}
              >
                {isProvider
                  ? 'Keep your status set to Available for Work so nearby homeowners see your profile first.'
                  : 'Browse verified service providers near your neighborhood and book a visit in seconds.'}
              </p>
              {!isProvider && (
                <Link to="/explore" className="btn btn-primary">
                  Browse nearby service providers
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '18px' }}>
              {filteredBookings.map((b) => {
                const viewerIsProviderForCard =
                  String(b.provider?._id) === String(user?._id);
                const viewerIsClientForCard =
                  String(b.client?._id) === String(user?._id);

                const counterpart = viewerIsProviderForCard ? b.client : b.provider;
                const counterpartRoleLabel = viewerIsProviderForCard
                  ? 'Homeowner'
                  : 'Service Provider';

                const meta = STATUS_META[b.status] || {
                  label: b.status,
                  tone: 'muted'
                };
                const isCancelledOrDeclined =
                  b.status === 'cancelled' || b.status === 'declined';
                const isHighlighted = String(b._id) === String(highlightId);
                const isBusy = updatingId === String(b._id);
                const { states: stepStates, step3Label } = getProgressStepState(b.status);

                const cardSpeech = `Booking ${b.bookingCode}. Status: ${meta.label}. ${counterpartRoleLabel}: ${
                  counterpart?.fullName || ''
                }. Service: ${b.packageName}, estimated direct rate ${
                  b.estimatedRatePkr
                } rupees. Scheduled for ${formatReadableDate(b.scheduledDate)}, ${
                  b.timeSlot
                }, at ${b.addressLine}, ${b.area}. ${
                  b.problemNote ? `Issue note: ${b.problemNote}` : ''
                }`;

                return (
                  <article
                    key={b._id}
                    className={`booking-manage-card ${isHighlighted ? 'highlighted' : ''}`}
                  >
                    {/* Card Top Row: Booking Code + Status Pill + Listen */}
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        paddingBottom: '16px',
                        borderBottom: '1px solid var(--border-hairline)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontFamily: 'Plus Jakarta Sans, sans-serif',
                            fontWeight: 700,
                            fontSize: '14px',
                            color: 'var(--ink-primary)'
                          }}
                        >
                          #{b.bookingCode}
                        </span>
                        <span className="status-pill-quiet">
                          <span
                            className="live-dot"
                            style={{
                              background:
                                meta.tone === 'active' || meta.tone === 'done'
                                  ? 'var(--accent)'
                                  : meta.tone === 'pending'
                                    ? 'var(--warning)'
                                    : '#9c9c94'
                            }}
                          />
                          <span>{meta.label}</span>
                        </span>
                        {b.urgency === 'urgent_today' && (
                          <span className="tag-quiet" style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                            Urgent · ASAP
                          </span>
                        )}
                      </div>

                      <ListenButton text={cardSpeech} />
                    </div>

                    {/* Live ETA Banner when En Route */}
                    {b.status === 'en_route' && (
                      <div className="eta-live-banner" style={{ marginTop: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '9px', fontWeight: 600 }}>
                          <span className="live-dot" />
                          <span>
                            On the way · Estimated arrival in ~{b.etaMinutes || 20} mins
                          </span>
                        </div>
                        {viewerIsProviderForCard && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runBookingTransition(
                                b._id,
                                {
                                  action: 'en_route',
                                  etaMinutes: (b.etaMinutes || 20) + 15
                                },
                                'ETA updated (+15 mins).'
                              )
                            }
                            className="btn btn-secondary btn-sm"
                          >
                            +15m ETA update
                          </button>
                        )}
                      </div>
                    )}

                    {/* Counterpart Identity & Service Scope Summary (ZERO Phone Number!) */}
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '16px',
                        marginTop: '18px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '13px', minWidth: 0 }}>
                        <img
                          src={resolveMediaUrl(counterpart?.avatarUrl)}
                          alt={counterpart?.fullName || counterpartRoleLabel}
                          width="48"
                          height="48"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/brand/default-avatar.svg';
                          }}
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            background: 'var(--bg-muted)',
                            flexShrink: 0
                          }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '11.5px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-tertiary)' }}>
                            {counterpartRoleLabel}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '1px' }}>
                            {!viewerIsProviderForCard && b.provider?._id ? (
                              <Link
                                to={`/provider/${b.provider._id}`}
                                style={{ fontWeight: 700, fontSize: '16px', color: 'var(--ink-primary)' }}
                              >
                                {counterpart?.fullName}
                              </Link>
                            ) : (
                              <strong style={{ fontWeight: 700, fontSize: '16px', color: 'var(--ink-primary)' }}>
                                {counterpart?.fullName || 'QuickRepair Member'}
                              </strong>
                            )}
                            {counterpart?.verification?.isIdentityVerified && (
                              <CheckCircle2 size={15} color="var(--accent)" />
                            )}
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
                            {b.packageName} · {b.serviceTitle}
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div
                          style={{
                            fontFamily: 'Plus Jakarta Sans, sans-serif',
                            fontSize: '19px',
                            fontWeight: 700,
                            color: 'var(--ink-primary)'
                          }}
                        >
                          PKR {b.estimatedRatePkr}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--ink-tertiary)' }}>
                          Direct on-site · Rs. 0 fee
                        </div>
                      </div>
                    </div>

                    {/* Date, Window & Address Strip */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: '12px 20px',
                        marginTop: '16px',
                        padding: '13px 16px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-stone)',
                        border: '1px solid var(--border-hairline)',
                        fontSize: '13.5px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
                        <Clock size={15} color="var(--ink-tertiary)" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                            {formatReadableDate(b.scheduledDate)}
                          </div>
                          <div style={{ color: 'var(--ink-secondary)', fontSize: '13px' }}>
                            {b.timeSlot}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
                        <MapPin size={15} color="var(--accent)" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                            {b.addressLine}
                          </div>
                          <div style={{ color: 'var(--ink-secondary)', fontSize: '13px' }}>
                            {b.area}, {b.city}
                            {b.landmark ? ` · ${b.landmark}` : ''}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Optional Problem Text / Voice Note */}
                    {(b.problemNote || b.problemVoiceUrl) && (
                      <div style={{ marginTop: '14px', display: 'grid', gap: '10px' }}>
                        {b.problemNote && (
                          <div style={{ fontSize: '13.8px', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                            <strong style={{ color: 'var(--ink-primary)' }}>Issue note:</strong>{' '}
                            {b.problemNote}
                          </div>
                        )}
                        {b.problemVoiceUrl && (
                          <div style={{ maxWidth: '380px' }}>
                            <AudioWavePlayer
                              src={b.problemVoiceUrl}
                              compact
                              label="Recorded issue voice note"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* 4-Step Visual Progress Tracker */}
                    {!isCancelledOrDeclined ? (
                      <div className="progress-stepper-4" aria-label="Booking progress">
                        {[
                          { label: 'Requested', state: stepStates[0] },
                          { label: 'Confirmed', state: stepStates[1] },
                          { label: step3Label, state: stepStates[2] },
                          { label: 'Completed', state: stepStates[3] }
                        ].map((st) => (
                          <div
                            key={st.label}
                            className={`progress-step-item ${st.state}`}
                          >
                            <div className="progress-step-bar" />
                            <span className="progress-step-lbl">{st.label}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        style={{
                          margin: '16px 0',
                          fontSize: '13px',
                          color: 'var(--ink-tertiary)'
                        }}
                      >
                        {b.status === 'declined' ? 'Declined' : 'Cancelled'}
                        {b.cancelReason ? ` · ${b.cancelReason}` : ''}
                      </div>
                    )}

                    {/* 1-Tap ETA Chips Row when Provider clicks "On My Way" */}
                    {etaPickerBookingId === String(b._id) && b.status === 'accepted' && (
                      <div className="eta-chips-row">
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-primary)', marginRight: '4px' }}>
                          Select arrival ETA:
                        </span>
                        {ETA_CHIPS.map((chip) => (
                          <button
                            key={chip.mins}
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runBookingTransition(
                                b._id,
                                { action: 'en_route', etaMinutes: chip.mins },
                                `Status updated: On the way (ETA ~${chip.label}).`
                              )
                            }
                            className="btn btn-primary btn-sm"
                            style={{ minHeight: '38px' }}
                          >
                            {chip.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setEtaPickerBookingId('')}
                          className="btn-text"
                          style={{ marginLeft: 'auto', fontSize: '12.5px' }}
                        >
                          Close
                        </button>
                      </div>
                    )}

                    {/* Crystal-Clear 1-Tap Role Action Footer */}
                    {!isCancelledOrDeclined && (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          paddingTop: '14px',
                          marginTop: '6px',
                          borderTop: '1px solid var(--border-hairline)'
                        }}
                      >
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
                          {/* SERVICE PROVIDER 1-TAP ACTIONS */}
                          {(viewerIsProviderForCard || isAdmin) && b.status === 'requested' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  runBookingTransition(
                                    b._id,
                                    { action: 'accept' },
                                    `Booking #${b.bookingCode} accepted!`
                                  )
                                }
                                className="btn btn-primary"
                              >
                                Accept Booking
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  runBookingTransition(
                                    b._id,
                                    { action: 'decline', cancelReason: 'Schedule full for selected slot' },
                                    `Booking #${b.bookingCode} declined.`
                                  )
                                }
                                className="btn btn-secondary"
                              >
                                Decline
                              </button>
                            </>
                          )}

                          {(viewerIsProviderForCard || isAdmin) && b.status === 'accepted' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                setEtaPickerBookingId((curr) =>
                                  curr === String(b._id) ? '' : String(b._id)
                                )
                              }
                              className="btn btn-primary"
                            >
                              <Navigation size={15} />
                              <span>On My Way</span>
                            </button>
                          )}

                          {(viewerIsProviderForCard || isAdmin) && b.status === 'en_route' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runBookingTransition(
                                  b._id,
                                  { action: 'start_work' },
                                  `Marked arrived & started work on #${b.bookingCode}.`
                                )
                              }
                              className="btn btn-primary"
                            >
                              Arrived & Start Work
                            </button>
                          )}

                          {(viewerIsProviderForCard || isAdmin) && b.status === 'in_progress' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runBookingTransition(
                                  b._id,
                                  { action: 'work_done' },
                                  `Work marked finished on #${b.bookingCode}. Awaiting homeowner confirmation.`
                                )
                              }
                              className="btn btn-primary"
                            >
                              Mark Work Finished
                            </button>
                          )}

                          {viewerIsProviderForCard && b.status === 'work_done' && (
                            <span style={{ fontSize: '13px', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                              Waiting for homeowner to confirm completion
                            </span>
                          )}

                          {/* HOMEOWNER 1-TAP ACTIONS */}
                          {(viewerIsClientForCard || isAdmin) && b.status === 'work_done' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runBookingTransition(
                                  b._id,
                                  { action: 'complete' },
                                  `Job #${b.bookingCode} confirmed completed!`
                                )
                              }
                              className="btn btn-primary"
                            >
                              <CheckCircle2 size={15} />
                              <span>Confirm Job Completed</span>
                            </button>
                          )}

                          {viewerIsClientForCard &&
                            (b.status === 'requested' || b.status === 'accepted') && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setRescheduleBooking(b);
                                    setReschedDate(b.scheduledDate || addDaysIso(1));
                                    setReschedSlot(
                                      TIME_WINDOWS.some((w) => w.id === b.timeSlot)
                                        ? b.timeSlot
                                        : TIME_WINDOWS[0].id
                                    );
                                  }}
                                  className="btn btn-secondary btn-sm"
                                  style={{ minHeight: '40px' }}
                                >
                                  Reschedule
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setCancelBookingTarget(b);
                                    setCancelReason('');
                                  }}
                                  className="btn btn-secondary btn-sm"
                                  style={{ minHeight: '40px', color: 'var(--danger)' }}
                                >
                                  Cancel Booking
                                </button>
                              </>
                            )}

                          {b.status === 'completed' && (
                            <span style={{ fontSize: '13px', color: 'var(--ink-tertiary)', fontWeight: 500 }}>
                              Visit completed · Direct settlement
                            </span>
                          )}
                        </div>

                        {/* Protected In-Platform Chat & Call Workspace Trigger */}
                        <button
                          type="button"
                          onClick={() => {
                            if (counterpart?._id) {
                              openConversationWith({
                                participantId: counterpart._id,
                                bookingId: b._id
                              });
                            } else {
                              setCommBooking(b);
                            }
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: '40px' }}
                        >
                          <MessageSquare size={14} />
                          <span>Platform Chat & Call</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 2A (HOMEOWNER): SAVED PROVIDERS
          ========================================================= */}
      {activeTab === 'saved' && !isProvider && (
        <div>
          {loadingSaved ? (
            <div className="grid-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton" style={{ height: '250px' }} />
              ))}
            </div>
          ) : savedLaborers.length === 0 && savedServices.length === 0 ? (
            <div className="qrs-card" style={{ padding: '52px 24px', textAlign: 'center' }}>
              <Heart size={26} color="var(--ink-tertiary)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>
                No saved service providers yet
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', marginBottom: '20px' }}>
                Tap the heart icon on any service provider profile or package to keep them handy here.
              </p>
              <Link to="/explore" className="btn btn-dark">
                Browse directory
              </Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '32px' }}>
              {savedLaborers.length > 0 && (
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>
                    Saved Service Providers ({savedLaborers.length})
                  </h2>
                  <div className="grid-3">
                    {savedLaborers.map((p) => (
                      <UstadCard key={p._id} ustad={p} />
                    ))}
                  </div>
                </div>
              )}

              {savedServices.length > 0 && (
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>
                    Saved Service Packages ({savedServices.length})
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
      )}

      {/* =========================================================
          TAB 2B (SERVICE PROVIDER): MY SERVICE PACKAGES
          ========================================================= */}
      {activeTab === 'packages' && isProvider && (
        <div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '22px'
            }}
          >
            <div>
              <h2 style={{ fontSize: '19px', fontWeight: 700 }}>
                Your published service packages ({myServices.length})
              </h2>
              <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
                Homeowners pick from these scope tiers when booking your services.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <Link to={`/provider/${user._id}`} className="btn btn-secondary btn-sm">
                <span>View Public Profile</span>
                <ArrowUpRight size={14} />
              </Link>
              <button
                type="button"
                onClick={() => setNewPkgModalOpen(true)}
                className="btn btn-primary btn-sm"
              >
                <Plus size={15} />
                <span>Add Package</span>
              </button>
            </div>
          </div>

          {loadingMyServices ? (
            <div className="grid-2">
              {[1, 2].map((n) => (
                <div key={n} className="skeleton" style={{ height: '240px' }} />
              ))}
            </div>
          ) : myServices.length === 0 ? (
            <div className="qrs-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
                No packages published yet
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', marginBottom: '18px' }}>
                Create a clear 3-tier service package so nearby homeowners can book you directly.
              </p>
              <button
                type="button"
                onClick={() => setNewPkgModalOpen(true)}
                className="btn btn-primary"
              >
                <Plus size={15} />
                <span>Publish First Package</span>
              </button>
            </div>
          ) : (
            <div className="grid-2">
              {myServices.map((srv) => (
                <ServiceCard key={srv._id} service={{ ...srv, laborer: user }} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 3: PROFILE & ADDRESS / COVERAGE PIN
          ========================================================= */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="qrs-card"
          style={{ padding: '32px 28px', maxWidth: '760px', display: 'grid', gap: '20px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 700 }}>
                {isProvider ? 'Service Provider Profile & Coverage Pin' : 'Homeowner Profile & Default Address'}
              </h2>
              <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)', marginTop: '2px' }}>
                Private login mobile: <strong>{user?.phoneNumber}</strong> (never shown publicly)
              </p>
            </div>
            <ListenButton text="Update your name, neighborhood map pin, and profile details here. Your mobile phone number is strictly private and never shown to others." />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <img
              src={resolveMediaUrl(profileForm.avatarUrl)}
              alt={profileForm.fullName}
              width="68"
              height="68"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/brand/default-avatar.svg';
              }}
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1px solid var(--border-subtle)'
              }}
            />
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} />
              <span>{uploadingAvatar ? 'Uploading...' : 'Change portrait'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <div className="grid-2">
            <div>
              <label className="form-label">Full name</label>
              <input
                className="form-input"
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
              />
            </div>

            <div>
              <label className="form-label">
                {isProvider ? 'Workshop / Base Street (optional)' : 'Default House / Street Address'}
              </label>
              <input
                className="form-input"
                value={profileForm.addressLine}
                onChange={(e) => setProfileForm({ ...profileForm, addressLine: e.target.value })}
                placeholder="House B-42, Block 13-D"
              />
            </div>
          </div>

          {isProvider && (
            <>
              <div className="grid-2">
                <div>
                  <label className="form-label">Primary service category</label>
                  <select
                    className="form-select"
                    value={profileForm.primaryTrade}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, primaryTrade: e.target.value })
                    }
                  >
                    {trades.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Professional headline</label>
                  <input
                    className="form-input"
                    value={profileForm.profession}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, profession: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid-2">
                <div>
                  <label className="form-label">Starting visit estimate (PKR)</label>
                  <input
                    type="number"
                    min="200"
                    step="50"
                    className="form-input"
                    value={profileForm.startingVisitFeePkr}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, startingVisitFeePkr: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className="form-label">
                    Coverage radius: {profileForm.serviceRadiusKm} km
                  </label>
                  <input
                    type="range"
                    min="3"
                    max="35"
                    value={profileForm.serviceRadiusKm}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, serviceRadiusKm: e.target.value })
                    }
                    style={{ width: '100%', marginTop: '12px', accentColor: 'var(--ink-primary)' }}
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Skills (comma separated)</label>
                <input
                  className="form-input"
                  value={profileForm.skills}
                  onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })}
                />
              </div>

              <div>
                <label className="form-label">30-second voice introduction</label>
                <VoiceRecorder
                  valueUrl={profileForm.voiceBioUrl}
                  onUploaded={(url) => setProfileForm({ ...profileForm, voiceBioUrl: url })}
                />
              </div>

              <div>
                <label className="form-label">Written overview</label>
                <textarea
                  className="form-textarea"
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                />
              </div>
            </>
          )}

          <div className="grid-2">
            <div>
              <label className="form-label">City</label>
              <select
                className="form-select"
                value={profileForm.city}
                onChange={(e) => handleProfileCityChange(e.target.value)}
              >
                {locations.map((l) => (
                  <option key={l.city} value={l.city}>
                    {l.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Neighborhood</label>
              <select
                className="form-select"
                value={profileForm.area}
                onChange={(e) => handleProfileAreaChange(e.target.value)}
              >
                {(profileCityObj?.areas || []).map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ProximityMap
            centerLat={profileForm.lat}
            centerLng={profileForm.lng}
            height="200px"
            selectable
            onSelectCoords={({ lat, lng }) => setProfileForm({ ...profileForm, lat, lng })}
          />

          <div>
            <button type="submit" disabled={savingProfile} className="btn btn-primary btn-lg">
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {/* =========================================================
          MODAL 1: PROTECTED PLATFORM CHAT, VOICE & CALL DRAWER
          ========================================================= */}
      {commBooking && (
        <div className="modal-backdrop" onClick={() => setCommBooking(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <div className="eyebrow">Booking #{commBooking.bookingCode}</div>
                <h2 style={{ fontSize: '19px', fontWeight: 700, marginTop: '2px' }}>
                  Platform Chat, Voice & Call
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCommBooking(null)}
                className="save-icon-btn"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="direct-settlement-box" style={{ marginBottom: '18px' }}>
              <ShieldCheck size={17} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ color: 'var(--ink-primary)' }}>Privacy protected.</strong>{' '}
                Personal phone numbers are never exposed on QuickRepair. All coordination — text chat, voice notes, in-app audio calls, and doorstep GPS pins — stays securely inside this booking room.
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '10px',
                marginBottom: '20px'
              }}
            >
              {[
                { icon: MessageSquare, title: 'Instant Chat', sub: 'Bilingual text' },
                { icon: Mic, title: 'Voice Notes', sub: 'Zero-typing audio' },
                { icon: PhoneCall, title: 'In-App Call', sub: 'Number masked' }
              ].map((ch) => {
                const IconComp = ch.icon;
                return (
                  <div
                    key={ch.title}
                    style={{
                      padding: '14px 12px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-hairline)',
                      background: 'var(--bg-stone)',
                      textAlign: 'center'
                    }}
                  >
                    <IconComp size={18} color="var(--ink-primary)" style={{ margin: '0 auto 6px' }} />
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-primary)' }}>
                      {ch.title}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--ink-tertiary)' }}>{ch.sub}</div>
                  </div>
                );
              })}
            </div>

            {commBooking.timeline?.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <div className="eyebrow" style={{ marginBottom: '10px' }}>
                  Booking Activity Log
                </div>
                <div
                  style={{
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px 16px',
                    display: 'grid',
                    gap: '10px'
                  }}
                >
                  {commBooking.timeline.map((ev, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        fontSize: '13px'
                      }}
                    >
                      <span style={{ color: 'var(--ink-primary)', fontWeight: 500 }}>
                        {ev.label}
                      </span>
                      <span style={{ color: 'var(--ink-faint)', fontSize: '11.5px', whiteSpace: 'nowrap' }}>
                        Step 0{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setCommBooking(null)}
              className="btn btn-dark"
              style={{ width: '100%' }}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: RESCHEDULE BOOKING (HOMEOWNER)
          ========================================================= */}
      {rescheduleBooking && (
        <div className="modal-backdrop" onClick={() => setRescheduleBooking(null)}>
          <form
            onSubmit={handleRescheduleSubmit}
            className="modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <div className="eyebrow">Booking #{rescheduleBooking.bookingCode}</div>
                <h2 style={{ fontSize: '19px', fontWeight: 700 }}>Reschedule Appointment</h2>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleBooking(null)}
                className="save-icon-btn"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: '16px', marginBottom: '22px' }}>
              <div>
                <label className="form-label">New date</label>
                <input
                  type="date"
                  min={addDaysIso(0)}
                  required
                  value={reschedDate}
                  onChange={(e) => setReschedDate(e.target.value)}
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label">New arrival window</label>
                <div style={{ display: 'grid', gap: '8px' }}>
                  {TIME_WINDOWS.map((win) => (
                    <button
                      key={win.id}
                      type="button"
                      onClick={() => setReschedSlot(win.id)}
                      className={`slot-card ${reschedSlot === win.id ? 'selected' : ''}`}
                      style={{ minHeight: '52px', flexDirection: 'row', alignItems: 'center' }}
                    >
                      <strong style={{ fontSize: '14px' }}>{win.title}</strong>
                      <span style={{ fontSize: '13px', color: 'var(--ink-tertiary)' }}>
                        {win.hours}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setRescheduleBooking(null)}
                className="btn btn-secondary"
              >
                Keep current
              </button>
              <button type="submit" className="btn btn-primary">
                Confirm New Time
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          MODAL 3: CANCEL BOOKING CONFIRMATION
          ========================================================= */}
      {cancelBookingTarget && (
        <div className="modal-backdrop" onClick={() => setCancelBookingTarget(null)}>
          <form
            onSubmit={handleCancelSubmit}
            className="modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '19px', fontWeight: 700 }}>
                Cancel Booking #{cancelBookingTarget.bookingCode}?
              </h2>
              <button
                type="button"
                onClick={() => setCancelBookingTarget(null)}
                className="save-icon-btn"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: '14px', color: 'var(--ink-secondary)', marginBottom: '16px' }}>
              There is no cancellation fee. Let the service provider know briefly if your plans changed.
            </p>

            <div style={{ marginBottom: '20px' }}>
              <label className="form-label">Reason (optional)</label>
              <input
                type="text"
                className="form-input"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Issue resolved or schedule changed"
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setCancelBookingTarget(null)}
                className="btn btn-secondary"
              >
                Go Back
              </button>
              <button type="submit" className="btn btn-danger">
                Confirm Cancellation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          MODAL 4: ADD NEW SERVICE PACKAGE (PROVIDER)
          ========================================================= */}
      {newPkgModalOpen && (
        <div className="modal-backdrop" onClick={() => setNewPkgModalOpen(false)}>
          <form
            onSubmit={handleCreatePackage}
            className="modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '19px', fontWeight: 700 }}>Publish Service Package</h2>
              <button
                type="button"
                onClick={() => setNewPkgModalOpen(false)}
                className="save-icon-btn"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: '14px', marginBottom: '20px' }}>
              <div>
                <label className="form-label">Package title</label>
                <input
                  className="form-input"
                  required
                  value={newPkgForm.title}
                  onChange={(e) => setNewPkgForm({ ...newPkgForm, title: e.target.value })}
                  placeholder="Complete Solar DB Panel & Breaker Inspection"
                />
              </div>

              <div>
                <label className="form-label">Scope description</label>
                <textarea
                  className="form-textarea"
                  required
                  value={newPkgForm.description}
                  onChange={(e) => setNewPkgForm({ ...newPkgForm, description: e.target.value })}
                  placeholder="Describe what tools and inspection steps are included."
                />
              </div>

              <div className="grid-3">
                <div>
                  <label className="form-label">Visit (PKR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={newPkgForm.visitPrice}
                    onChange={(e) => setNewPkgForm({ ...newPkgForm, visitPrice: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">Standard (PKR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={newPkgForm.standardPrice}
                    onChange={(e) =>
                      setNewPkgForm({ ...newPkgForm, standardPrice: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="form-label">Major (PKR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={newPkgForm.majorPrice}
                    onChange={(e) => setNewPkgForm({ ...newPkgForm, majorPrice: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setNewPkgModalOpen(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={creatingPkg} className="btn btn-primary">
                {creatingPkg ? 'Publishing...' : 'Publish Package'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
