import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Calendar,
  Clock,
  MessageSquare,
  ShieldCheck,
  Navigation,
  X,
  Plus,
  Heart,
  ArrowUpRight,
  Upload,
  Star,
  Award,
  AlertTriangle,
  Edit3,
  PauseCircle,
  PlayCircle,
  Trash2,
  FileText,
  RotateCcw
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

const ENDORSEMENT_OPTIONS = [
  'Solved First Visit',
  'On-Time Arrival',
  'Transparent Direct Rate',
  'Neat & Courteous',
  'Proper Tools & Skill'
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
  const step3Label =
    status === 'in_progress'
      ? 'In Progress'
      : status === 'work_done'
        ? 'Work Done'
        : 'On the Way';

  if (status === 'requested') return { states: ['current', '', '', ''], step3Label };
  if (status === 'accepted') return { states: ['done', 'current', '', ''], step3Label };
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

  const { user, setUser, updateProfile, trades, locations, lang, notify } = useApp();
  const { socket, openConversationWith } = useRealtime();

  const isProvider = user?.role === 'laborer' || user?.role === 'serviceProvider';
  const isAdmin = user?.role === 'admin';

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'bookings');
  const [statusFilter, setStatusFilter] = useState('all');

  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [etaPickerBookingId, setEtaPickerBookingId] = useState('');

  // Details / Timeline & Report Modal
  const [detailBooking, setDetailBooking] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('late_arrival');
  const [reportDesc, setReportDesc] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  // Reschedule & Cancel Modals
  const [rescheduleBooking, setRescheduleBooking] = useState(null);
  const [reschedDate, setReschedDate] = useState(addDaysIso(1));
  const [reschedSlot, setReschedSlot] = useState(TIME_WINDOWS[0].id);
  const [cancelBookingTarget, setCancelBookingTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // 4-Pillar Verified Review Modal State (Homeowner)
  const [reviewTargetBooking, setReviewTargetBooking] = useState(null);
  const [reviewSubs, setReviewSubs] = useState({
    skillQuality: 5,
    punctuality: 5,
    behavior: 5,
    fairPricing: 5
  });
  const [reviewTags, setReviewTags] = useState(['Solved First Visit', 'On-Time Arrival']);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewVoiceUrl, setReviewVoiceUrl] = useState('');
  const [reviewPhotos, setReviewPhotos] = useState([]);
  const [uploadingRevPhoto, setUploadingRevPhoto] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  // Saved Tab Data (Homeowner)
  const [savedLaborers, setSavedLaborers] = useState([]);
  const [savedServices, setSavedServices] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // My Packages Tab Data (Service Provider)
  const [myServices, setMyServices] = useState([]);
  const [loadingMyServices, setLoadingMyServices] = useState(false);
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState('');
  const [pkgForm, setPkgForm] = useState({
    title: '',
    description: '',
    visitPrice: user?.startingVisitFeePkr || 500,
    standardPrice: (user?.startingVisitFeePkr || 500) * 3,
    majorPrice: (user?.startingVisitFeePkr || 500) * 7
  });
  const [savingPkg, setSavingPkg] = useState(false);

  // Credibility, Growth Coach & Verification Tab Data (Service Provider)
  const [coachData, setCoachData] = useState(null);
  const [loadingCoach, setLoadingCoach] = useState(false);
  const [verifDocs, setVerifDocs] = useState([]);
  const [verifNote, setVerifNote] = useState('');
  const [uploadingVerif, setUploadingVerif] = useState(false);
  const [submittingVerif, setSubmittingVerif] = useState(false);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);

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
        if (found) setDetailBooking(found);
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

  const loadCoachAndVerification = useCallback(async () => {
    if (!isProvider) return;
    try {
      setLoadingCoach(true);
      const res = await apiRequest('/api/verification/coach');
      setCoachData(res);
      setVerifDocs(res.verification?.documentUrls || []);
      setVerifNote(res.verification?.badgeLabel || '');
    } catch (_err) {
      // silent fallback
    } finally {
      setLoadingCoach(false);
    }
  }, [isProvider]);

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
      apiRequest(`/api/services?laborerId=${user._id}&includePaused=true&radiusKm=all`)
        .then((res) => setMyServices(res.services || []))
        .catch(() => setMyServices([]))
        .finally(() => setLoadingMyServices(false));
    }
    if (activeTab === 'credibility' && isProvider) {
      loadCoachAndVerification();
    }
  }, [
    activeTab,
    isProvider,
    loadCoachAndVerification,
    user?._id,
    user?.savedLaborers?.length,
    user?.savedServices?.length
  ]);

  const kpis = useMemo(() => {
    const pending = bookings.filter((b) =>
      isProvider
        ? b.status === 'requested'
        : b.status === 'requested' || b.status === 'work_done'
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
    if (statusFilter === 'pending') return bookings.filter((b) => b.status === 'requested');
    if (statusFilter === 'completed') return bookings.filter((b) => b.status === 'completed');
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

  const openReviewModalForBooking = (b) => {
    setReviewTargetBooking(b);
    setReviewSubs({
      skillQuality: 5,
      punctuality: 5,
      behavior: 5,
      fairPricing: 5
    });
    setReviewTags(['Solved First Visit', 'On-Time Arrival']);
    setReviewComment('');
    setReviewVoiceUrl('');
    setReviewPhotos([]);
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
      if (detailBooking && String(detailBooking._id) === String(updated._id)) {
        setDetailBooking(updated);
      }
      setEtaPickerBookingId('');
      if (successMsg) notify(successMsg);

      // Automatically prompt Homeowner with the 4-Pillar Verified Review modal right upon job completion!
      if (payload.action === 'complete' && !isProvider && !updated.isReviewed) {
        openReviewModalForBooking(updated);
      }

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

  // 4-Pillar Verified Review Submission
  const computedReviewOverall = useMemo(() => {
    return (
      Math.round(
        (0.4 * reviewSubs.skillQuality +
          0.25 * reviewSubs.punctuality +
          0.2 * reviewSubs.behavior +
          0.15 * reviewSubs.fairPricing) *
          10
      ) / 10
    );
  }, [reviewSubs]);

  const toggleReviewTag = (tag) => {
    setReviewTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleReviewPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadingRevPhoto(true);
      const up = await uploadMediaFile('image', file, file.name);
      setReviewPhotos((prev) => [...prev, up.url]);
      notify('Work photo attached to review.');
    } catch (err) {
      notify(err.message || 'Photo upload failed', 'error');
    } finally {
      setUploadingRevPhoto(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTargetBooking) return;
    try {
      setSubmittingReview(true);
      const res = await apiRequest('/api/reviews', {
        method: 'POST',
        body: {
          bookingId: reviewTargetBooking._id,
          subRatings: reviewSubs,
          endorsementTags: reviewTags,
          comment: reviewComment.trim(),
          voiceReviewUrl: reviewVoiceUrl,
          workPhotos: reviewPhotos
        }
      });

      setBookings((prev) =>
        prev.map((b) =>
          String(b._id) === String(reviewTargetBooking._id)
            ? { ...b, isReviewed: true, review: res.review?._id }
            : b
        )
      );
      setReviewTargetBooking(null);
      notify('Thank you! Your verified 4-pillar review is now live.');
    } catch (err) {
      notify(err.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Report Submission inside Details & Timeline Modal
  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!detailBooking || !reportDesc.trim()) return;
    try {
      setSubmittingReport(true);
      await apiRequest('/api/reports', {
        method: 'POST',
        body: {
          bookingId: detailBooking._id,
          reason: reportReason,
          description: reportDesc.trim()
        }
      });
      setReportOpen(false);
      setReportDesc('');
      notify('Issue reported to QuickRepair Trust & Operations.');
    } catch (err) {
      notify(err.message || 'Could not submit report', 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  // Service Package Create / Edit / Pause / Delete
  const openCreatePackageModal = () => {
    setEditingPkgId('');
    setPkgForm({
      title: '',
      description: '',
      visitPrice: user?.startingVisitFeePkr || 500,
      standardPrice: (user?.startingVisitFeePkr || 500) * 3,
      majorPrice: (user?.startingVisitFeePkr || 500) * 7
    });
    setPkgModalOpen(true);
  };

  const openEditPackageModal = (srv) => {
    const pkgs = srv.packages || [];
    setEditingPkgId(String(srv._id));
    setPkgForm({
      title: srv.title || '',
      description: srv.description || '',
      visitPrice: pkgs[0]?.estimatedPricePkr || srv.startingPricePkr || 500,
      standardPrice: pkgs[1]?.estimatedPricePkr || (srv.startingPricePkr || 500) * 3,
      majorPrice: pkgs[2]?.estimatedPricePkr || (srv.startingPricePkr || 500) * 7
    });
    setPkgModalOpen(true);
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    if (!pkgForm.title.trim() || !pkgForm.description.trim()) return;

    const packagesPayload = [
      {
        tierKey: 'visit_diagnosis',
        tierName: 'Visit & Fault Diagnosis',
        description: 'Doorstep inspection and direct labor estimate.',
        estimatedPricePkr: Number(pkgForm.visitPrice) || 500,
        estimatedDuration: '30 – 60 mins',
        includedItems: ['Doorstep Visit', 'Fault Inspection']
      },
      {
        tierKey: 'standard_repair',
        tierName: 'Standard Repair Job',
        description: 'Complete standard repair job with full testing.',
        estimatedPricePkr: Number(pkgForm.standardPrice) || 1500,
        estimatedDuration: '1.5 – 3 hours',
        includedItems: ['Complete Repair', 'Safety Testing']
      },
      {
        tierKey: 'complete_overhaul',
        tierName: 'Full Installation / Major Work',
        description: 'Comprehensive multi-point fitting or full-day work.',
        estimatedPricePkr: Number(pkgForm.majorPrice) || 3500,
        estimatedDuration: '4 – 7 hours',
        includedItems: ['Multi-Point Work', 'Clean Handover']
      }
    ];

    try {
      setSavingPkg(true);
      if (editingPkgId) {
        const res = await apiRequest(`/api/services/${editingPkgId}`, {
          method: 'PATCH',
          body: {
            title: pkgForm.title.trim(),
            description: pkgForm.description.trim(),
            packages: packagesPayload
          }
        });
        setMyServices((prev) =>
          prev.map((s) => (String(s._id) === editingPkgId ? res.service : s))
        );
        notify('Service package rates updated.');
      } else {
        const res = await apiRequest('/api/services', {
          method: 'POST',
          body: {
            title: pkgForm.title.trim(),
            description: pkgForm.description.trim(),
            category: user.primaryTrade || 'electrical',
            subSkills: user.skills || [],
            packages: packagesPayload
          }
        });
        setMyServices((prev) => [res.service, ...prev]);
        notify('New service package published.');
      }
      setPkgModalOpen(false);
    } catch (err) {
      notify(err.message || 'Could not save package', 'error');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleTogglePackageActive = async (srv) => {
    try {
      const nextActive = srv.isActive === false;
      const res = await apiRequest(`/api/services/${srv._id}`, {
        method: 'PATCH',
        body: { isActive: nextActive }
      });
      setMyServices((prev) =>
        prev.map((s) => (String(s._id) === String(srv._id) ? res.service : s))
      );
      notify(nextActive ? 'Package activated in search.' : 'Package paused.');
    } catch (err) {
      notify(err.message || 'Could not update package status', 'error');
    }
  };

  const handleDeletePackage = async (srvId) => {
    try {
      await apiRequest(`/api/services/${srvId}`, { method: 'DELETE' });
      setMyServices((prev) => prev.filter((s) => String(s._id) !== String(srvId)));
      notify('Service package deleted.');
    } catch (err) {
      notify(err.message || 'Could not delete package', 'error');
    }
  };

  // Verification Document Upload & Submit (Service Provider)
  const handleVerifDocUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadingVerif(true);
      const up = await uploadMediaFile('image', file, file.name);
      setVerifDocs((prev) => [...prev.slice(0, 3), up.url]);
      notify('Credential photo uploaded. Click Submit for Verification.');
    } catch (err) {
      notify(err.message || 'Could not upload document photo', 'error');
    } finally {
      setUploadingVerif(false);
    }
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    if (verifDocs.length === 0) {
      notify('Please upload a CNIC or workshop photo first.', 'error');
      return;
    }
    try {
      setSubmittingVerif(true);
      const res = await apiRequest('/api/verification/submit', {
        method: 'POST',
        body: {
          documentUrls: verifDocs,
          note: verifNote.trim()
        }
      });
      setCoachData((prev) =>
        prev ? { ...prev, verification: res.verification } : prev
      );
      const nextUser = { ...user, verification: res.verification };
      setUser(nextUser);
      localStorage.setItem('qrs_user', JSON.stringify(nextUser));
      notify(res.message || 'Submitted for verification!');
    } catch (err) {
      notify(err.message || 'Verification submission failed', 'error');
    } finally {
      setSubmittingVerif(false);
    }
  };

  // 1-Tap Work Portfolio Photo Uploader (Service Provider)
  const handlePortfolioUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadingPortfolio(true);
      const up = await uploadMediaFile('image', file, file.name);
      const currentList = coachData?.portfolioPhotos || user?.portfolioPhotos || [];
      const updatedList = [
        {
          url: up.url,
          caption: `${user.profession || 'Completed Work'} — ${user.area}`
        },
        ...currentList
      ].slice(0, 12);
      await updateProfile({ portfolioPhotos: updatedList });
      setCoachData((prev) =>
        prev ? { ...prev, portfolioPhotos: updatedList } : prev
      );
      notify('Work photo added to your public portfolio gallery.');
    } catch (err) {
      notify(err.message || 'Could not upload portfolio photo', 'error');
    } finally {
      setUploadingPortfolio(false);
    }
  };

  const handleRemovePortfolioPhoto = async (idxToRemove) => {
    try {
      const currentList = coachData?.portfolioPhotos || user?.portfolioPhotos || [];
      const updatedList = currentList.filter((_, i) => i !== idxToRemove);
      await updateProfile({ portfolioPhotos: updatedList });
      setCoachData((prev) =>
        prev ? { ...prev, portfolioPhotos: updatedList } : prev
      );
      notify('Photo removed from portfolio.');
    } catch (err) {
      notify(err.message || 'Could not update portfolio', 'error');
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
      }. Credibility score ${user?.credibility?.score || 74} percent. You have ${
        kpis.pending
      } incoming booking requests awaiting confirmation, ${
        kpis.active
      } active bookings, and ${kpis.completed} completed visits.`
    : `Homeowner Workspace for ${user?.fullName}. You have ${kpis.pending} bookings awaiting action, ${kpis.active} active or scheduled visits, and ${kpis.completed} completed visits.`;

  return (
    <div className="qrs-container" style={{ padding: '36px 24px 72px' }}>
      {/* Executive Admin Shortcut Card when signed in as Admin */}
      {isAdmin && (
        <div
          className="qrs-card"
          style={{
            padding: '18px 22px',
            marginBottom: '22px',
            background: '#181818',
            color: '#ffffff',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px'
          }}
        >
          <div>
            <div className="eyebrow" style={{ color: '#a8a8a0', marginBottom: '2px' }}>
              Platform Governance
            </div>
            <strong style={{ fontSize: '15.5px' }}>
              QuickRepair Executive Admin Command Center
            </strong>
          </div>
          <Link to="/admin" className="btn btn-primary btn-sm">
            <span>Open Admin Center</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>
      )}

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
              color: 'var(--ink-tertiary)',
              flexWrap: 'wrap'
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
                  {user.credibility.score}% Credibility ({user.credibility.tier || 'Verified Skilled'})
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

        {isProvider && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'credibility'}
            onClick={() => setActiveTab('credibility')}
            className={`dash-tab-btn ${activeTab === 'credibility' ? 'active' : ''}`}
          >
            <span>Credibility & Verification</span>
          </button>
        )}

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
            <div className="qrs-card" style={{ padding: '52px 24px', textAlign: 'center' }}>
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
                    {/* Card Top Row */}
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
                                    ? '#a16207'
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
                        {b.isReviewed && (
                          <span className="tag-quiet" style={{ color: 'var(--ink-primary)', fontWeight: 600 }}>
                            <Star size={11} fill="var(--ink-primary)" color="var(--ink-primary)" />
                            <span>Verified Review Posted</span>
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setDetailBooking(b);
                            setReportOpen(false);
                          }}
                          className="btn-text"
                          style={{ fontSize: '12.5px', padding: '4px 9px', minHeight: '32px' }}
                        >
                          <FileText size={13} style={{ display: 'inline', marginRight: '4px' }} />
                          Details & Timeline
                        </button>
                        <ListenButton text={cardSpeech} />
                      </div>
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
                      <div style={{ margin: '16px 0', fontSize: '13px', color: 'var(--ink-tertiary)' }}>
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

                    {/* Role Action Footer */}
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
                                  {
                                    action: 'decline',
                                    cancelReason: 'Schedule full for selected slot'
                                  },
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
                          b.status === 'completed' &&
                          !b.isReviewed && (
                            <button
                              type="button"
                              onClick={() => openReviewModalForBooking(b)}
                              className="btn btn-primary btn-sm"
                              style={{ minHeight: '40px' }}
                            >
                              <Star size={14} />
                              <span>Leave Verified Review</span>
                            </button>
                          )}

                        {viewerIsClientForCard &&
                          (b.status === 'completed' || isCancelledOrDeclined) &&
                          b.provider?._id && (
                            <Link
                              to={`/book/${b.provider._id}${
                                b.service ? `?service=${b.service}` : ''
                              }`}
                              className="btn btn-secondary btn-sm"
                              style={{ minHeight: '40px' }}
                            >
                              <RotateCcw size={13} />
                              <span>Book Again</span>
                            </Link>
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
                      </div>

                      {/* Protected In-Platform Chat & Call Workspace Trigger */}
                      {!isCancelledOrDeclined && counterpart?._id && (
                        <button
                          type="button"
                          onClick={() =>
                            openConversationWith({
                              participantId: counterpart._id,
                              bookingId: b._id
                            })
                          }
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: '40px' }}
                        >
                          <MessageSquare size={14} />
                          <span>Platform Chat & Call</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 1B (SERVICE PROVIDER): CREDIBILITY, GROWTH COACH & VERIFICATION
          ========================================================= */}
      {activeTab === 'credibility' && isProvider && (
        <div style={{ display: 'grid', gap: '24px' }}>
          {loadingCoach && !coachData ? (
            <div className="skeleton" style={{ height: '300px' }} />
          ) : (
            <>
              {/* 4-Column Credibility & Tier Standing Ledger */}
              <div className="profile-cred-ledger" style={{ margin: 0 }}>
                <div className="profile-cred-cell">
                  <div className="profile-cred-num">
                    {coachData?.credibility?.score ?? user?.credibility?.score ?? 74}%
                  </div>
                  <div className="profile-cred-lbl">Account credibility score</div>
                </div>
                <div className="profile-cred-cell">
                  <div className="profile-cred-num" style={{ fontSize: '19px' }}>
                    {coachData?.coach?.currentTier || user?.credibility?.tier || 'New Provider'}
                  </div>
                  <div className="profile-cred-lbl">Current marketplace tier</div>
                </div>
                <div className="profile-cred-cell">
                  <div className="profile-cred-num">
                    {(coachData?.credibility?.averageRating || user?.credibility?.averageRating || 0).toFixed(1)} ★
                  </div>
                  <div className="profile-cred-lbl">
                    {coachData?.credibility?.totalReviews || user?.credibility?.totalReviews || 0} verified reviews
                  </div>
                </div>
                <div className="profile-cred-cell">
                  <div className="profile-cred-num">
                    {coachData?.credibility?.repeatClients ?? user?.credibility?.repeatClients ?? 0}
                  </div>
                  <div className="profile-cred-lbl">Repeat households</div>
                </div>
              </div>

              <div className="grid-2" style={{ alignItems: 'start' }}>
                {/* Bilingual Audio Skill-Growth Coach */}
                <div className="qrs-card" style={{ padding: '28px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '12px',
                      marginBottom: '16px'
                    }}
                  >
                    <div>
                      <div className="eyebrow" style={{ marginBottom: '4px' }}>
                        <Award size={13} color="var(--accent)" />
                        <span>Skill-Growth & Ranking Coach</span>
                      </div>
                      <h2 style={{ fontSize: '19px', fontWeight: 700 }}>
                        {lang === 'ur'
                          ? 'اپنی رینکنگ اور کام بڑھانے کی رہنمائی'
                          : 'How to climb local search rankings'}
                      </h2>
                    </div>

                    {coachData?.coach && (
                      <ListenButton
                        text={
                          lang === 'ur'
                            ? coachData.coach.speechSummaryUr
                            : coachData.coach.speechSummaryEn
                        }
                      />
                    )}
                  </div>

                  {coachData?.coach && (
                    <>
                      {/* Progress Bar to Next Tier */}
                      <div
                        style={{
                          padding: '14px 16px',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--bg-stone)',
                          border: '1px solid var(--border-hairline)',
                          marginBottom: '18px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '8px' }}>
                          <strong style={{ color: 'var(--ink-primary)' }}>
                            Progress toward {coachData.coach.nextTier}
                          </strong>
                          <span style={{ color: 'var(--ink-secondary)', fontWeight: 600 }}>
                            {coachData.coach.score}% / {coachData.coach.targetScore}%
                          </span>
                        </div>
                        <div className="hist-track" style={{ height: '7px' }}>
                          <div
                            className="hist-fill"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round(
                                  (coachData.coach.score / coachData.coach.targetScore) * 100
                                )
                              )}%`,
                              background: 'var(--accent)'
                            }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gap: '10px', marginBottom: '18px', fontSize: '13.5px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--ink-tertiary)' }}>Strongest pillar</span>
                          <strong style={{ color: 'var(--ink-primary)' }}>
                            {lang === 'ur'
                              ? coachData.coach.strongestPillar.labelUr
                              : coachData.coach.strongestPillar.labelEn}{' '}
                            ({(coachData.coach.strongestPillar.score || 5).toFixed(1)} ★)
                          </strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--ink-tertiary)' }}>Recommended focus</span>
                          <strong style={{ color: 'var(--accent)' }}>
                            {lang === 'ur'
                              ? coachData.coach.focusPillar.labelUr
                              : coachData.coach.focusPillar.labelEn}
                          </strong>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gap: '10px' }}>
                        {(lang === 'ur'
                          ? coachData.coach.actionStepsUr
                          : coachData.coach.actionStepsEn
                        ).map((tip, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              gap: '10px',
                              fontSize: '13.8px',
                              color: 'var(--ink-secondary)',
                              lineHeight: 1.55,
                              paddingTop: '10px',
                              borderTop: '1px solid var(--border-hairline)'
                            }}
                          >
                            <strong style={{ color: 'var(--ink-tertiary)', fontSize: '12px' }}>
                              0{idx + 1}
                            </strong>
                            <span>{tip}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  <div style={{ marginTop: '20px' }}>
                    <Link to="/leaderboard" className="btn btn-secondary btn-sm">
                      <span>View Top Providers Leaderboard</span>
                      <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </div>

                {/* 1-Card Identity & Trade Verification Uploader */}
                <div className="qrs-card" style={{ padding: '28px' }}>
                  <div className="eyebrow" style={{ marginBottom: '4px' }}>
                    Trust & Verification (+10% Score)
                  </div>
                  <h2 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '10px' }}>
                    CNIC & Trade Credential Badge
                  </h2>

                  {user?.verification?.isIdentityVerified ? (
                    <div
                      style={{
                        padding: '18px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-stone)',
                        border: '1px solid var(--border-hairline)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '12px'
                      }}
                    >
                      <CheckCircle2 size={22} color="var(--accent)" style={{ flexShrink: 0 }} />
                      <div>
                        <strong style={{ fontSize: '15px', color: 'var(--ink-primary)' }}>
                          Verified Service Provider
                        </strong>
                        <p style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', marginTop: '4px', lineHeight: 1.55 }}>
                          Your green Verified checkmark and +10% credibility bonus are active across search results and leaderboards.
                        </p>
                      </div>
                    </div>
                  ) : (coachData?.verification?.status || user?.verification?.status) ===
                    'pending' ? (
                    <div
                      style={{
                        padding: '18px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-stone)',
                        border: '1px solid var(--border-hairline)'
                      }}
                    >
                      <strong style={{ fontSize: '15px', color: 'var(--ink-primary)' }}>
                        Verification Under Review
                      </strong>
                      <p style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', marginTop: '4px', lineHeight: 1.55 }}>
                        Your submitted credential photo is currently in the QuickRepair Admin review queue. You will receive an instant notification once approved.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitVerification} style={{ display: 'grid', gap: '14px' }}>
                      <p style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                        Upload a clear photo of your CNIC front, trade diploma, or workshop signboard to unlock the Verified checkmark and +10% credibility boost.
                      </p>

                      <label
                        className="btn btn-secondary"
                        style={{ cursor: 'pointer', justifyContent: 'center' }}
                      >
                        <Upload size={15} />
                        <span>
                          {uploadingVerif
                            ? 'Uploading photo...'
                            : 'Upload CNIC / Workshop Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleVerifDocUpload}
                          disabled={uploadingVerif}
                          style={{ display: 'none' }}
                        />
                      </label>

                      {verifDocs.length > 0 && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {verifDocs.map((u, idx) => (
                            <img
                              key={idx}
                              src={resolveMediaUrl(u)}
                              alt="Uploaded credential"
                              width="84"
                              height="58"
                              style={{
                                width: '84px',
                                height: '58px',
                                objectFit: 'cover',
                                borderRadius: 'var(--radius-xs)',
                                border: '1px solid var(--border-subtle)'
                              }}
                            />
                          ))}
                        </div>
                      )}

                      <div>
                        <label className="form-label">Short note (optional)</label>
                        <input
                          type="text"
                          className="form-input"
                          value={verifNote}
                          onChange={(e) => setVerifNote(e.target.value)}
                          placeholder="Example: 10 years electrical shop in Federal B Area"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingVerif || verifDocs.length === 0}
                        className="btn btn-primary"
                      >
                        {submittingVerif ? 'Submitting...' : 'Submit for Verified Badge'}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* 1-Tap Visual Work Portfolio Manager */}
              <div className="qrs-card" style={{ padding: '28px' }}>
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
                    <h3 style={{ fontSize: '18px', fontWeight: 700 }}>
                      Your Work Portfolio Photos (
                      {(coachData?.portfolioPhotos || user?.portfolioPhotos || []).length})
                    </h3>
                    <p style={{ fontSize: '13.5px', color: 'var(--ink-tertiary)' }}>
                      Show real photos of your finished installations and repairs — zero writing required.
                    </p>
                  </div>

                  <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} />
                    <span>
                      {uploadingPortfolio ? 'Uploading...' : 'Add Completed Work Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePortfolioUpload}
                      disabled={uploadingPortfolio}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>

                <div className="portfolio-grid">
                  {(coachData?.portfolioPhotos || user?.portfolioPhotos || []).map((ph, idx) => (
                    <div key={idx} className="portfolio-thumb" style={{ cursor: 'default' }}>
                      <img
                        src={resolveMediaUrl(ph.url)}
                        alt={ph.caption || 'Work photo'}
                        width="280"
                        height="180"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePortfolioPhoto(idx)}
                        aria-label="Remove portfolio photo"
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: 'rgba(24,24,24,0.78)',
                          color: '#ffffff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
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
          TAB 2B (SERVICE PROVIDER): MY SERVICE PACKAGES (FULL CRUD!)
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
                Edit scope rates anytime, or pause a package temporarily when booked out.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <Link to={`/provider/${user._id}`} className="btn btn-secondary btn-sm">
                <span>View Public Profile</span>
                <ArrowUpRight size={14} />
              </Link>
              <button
                type="button"
                onClick={openCreatePackageModal}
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
              <button type="button" onClick={openCreatePackageModal} className="btn btn-primary">
                <Plus size={15} />
                <span>Publish First Package</span>
              </button>
            </div>
          ) : (
            <div className="grid-2">
              {myServices.map((srv) => {
                const isPaused = srv.isActive === false;
                return (
                  <div key={srv._id} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ opacity: isPaused ? 0.65 : 1 }}>
                      <ServiceCard service={{ ...srv, laborer: user }} />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '8px 14px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-stone)',
                        border: '1px solid var(--border-hairline)',
                        flexWrap: 'wrap'
                      }}
                    >
                      <span className="status-pill-quiet" style={{ fontSize: '12px' }}>
                        <span className={`live-dot ${isPaused ? 'offline' : ''}`} />
                        <span>{isPaused ? 'Paused' : 'Active in search'}</span>
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => openEditPackageModal(srv)}
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: '32px', padding: '4px 10px', fontSize: '12px' }}
                        >
                          <Edit3 size={12} />
                          <span>Edit Rates</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePackageActive(srv)}
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: '32px', padding: '4px 10px', fontSize: '12px' }}
                        >
                          {isPaused ? <PlayCircle size={12} /> : <PauseCircle size={12} />}
                          <span>{isPaused ? 'Activate' : 'Pause'}</span>
                        </button>
                        {myServices.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeletePackage(srv._id)}
                            className="btn btn-secondary btn-sm"
                            style={{
                              minHeight: '32px',
                              padding: '4px 9px',
                              fontSize: '12px',
                              color: 'var(--danger)'
                            }}
                            aria-label="Delete package"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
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
                {isProvider
                  ? 'Service Provider Profile & Coverage Pin'
                  : 'Homeowner Profile & Default Address'}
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
          MODAL 1: 4-PILLAR VERIFIED REVIEW MODAL (HOMEOWNER)
          ========================================================= */}
      {reviewTargetBooking && (
        <div className="modal-backdrop" onClick={() => setReviewTargetBooking(null)}>
          <form
            onSubmit={handleSubmitReview}
            className="modal-panel"
            style={{ maxWidth: '580px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '16px' }}>
              <div>
                <div className="eyebrow">
                  Verified Booking #{reviewTargetBooking.bookingCode}
                </div>
                <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '2px' }}>
                  Rate {reviewTargetBooking.provider?.fullName || 'Service Provider'}
                </h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ListenButton text="Rate the service provider across four pillars: skill quality, punctuality, professionalism, and fair direct pricing. You can also select quick endorsement tags, type a comment, or record a voice review." />
                <button
                  type="button"
                  onClick={() => setReviewTargetBooking(null)}
                  className="save-icon-btn"
                  aria-label="Close review modal"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '10px', marginBottom: '18px' }}>
              {[
                { key: 'skillQuality', label: 'Skill & finish quality (40%)' },
                { key: 'punctuality', label: 'Punctuality & ETA accuracy (25%)' },
                { key: 'behavior', label: 'Professionalism & neatness (20%)' },
                { key: 'fairPricing', label: 'Fair direct pricing (15%)' }
              ].map((pillar) => {
                const currentVal = reviewSubs[pillar.key] || 5;
                return (
                  <div key={pillar.key} className="star-picker-row">
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--ink-primary)' }}>
                      {pillar.label}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() =>
                            setReviewSubs((prev) => ({ ...prev, [pillar.key]: num }))
                          }
                          className={`star-btn ${num <= currentVal ? 'filled' : ''}`}
                          aria-label={`${pillar.label} ${num} stars`}
                        >
                          <Star
                            size={19}
                            fill={num <= currentVal ? 'currentColor' : 'none'}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-stone)',
                marginBottom: '16px',
                fontSize: '13.5px'
              }}
            >
              <span style={{ color: 'var(--ink-secondary)' }}>Calculated weighted rating</span>
              <strong style={{ fontSize: '16px', color: 'var(--ink-primary)' }}>
                {computedReviewOverall.toFixed(1)} ★
              </strong>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label className="form-label">Endorse strengths (tap any)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                {ENDORSEMENT_OPTIONS.map((tag) => {
                  const selected = reviewTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleReviewTag(tag)}
                      className={`filter-chip-toggle ${selected ? 'active' : ''}`}
                      style={{ height: '32px', fontSize: '12px' }}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label className="form-label">Written review</label>
              <textarea
                className="form-textarea"
                style={{ minHeight: '84px' }}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share how the diagnosis, workmanship, and direct pricing went..."
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label className="form-label">
                Optional 20-second voice review (service providers can listen directly)
              </label>
              <VoiceRecorder
                valueUrl={reviewVoiceUrl}
                onUploaded={setReviewVoiceUrl}
                maxSeconds={20}
                helperText="Optional spoken feedback in English or Urdu."
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>
                  Completed work photo (optional)
                </label>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={13} />
                  <span>{uploadingRevPhoto ? 'Uploading...' : 'Attach Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleReviewPhotoUpload}
                    disabled={uploadingRevPhoto}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>
              {reviewPhotos.length > 0 && (
                <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                  {reviewPhotos.map((u, idx) => (
                    <img
                      key={idx}
                      src={resolveMediaUrl(u)}
                      alt="Attached work"
                      width="72"
                      height="52"
                      style={{
                        width: '72px',
                        height: '52px',
                        objectFit: 'cover',
                        borderRadius: 'var(--radius-xs)'
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setReviewTargetBooking(null)}
                className="btn btn-secondary"
              >
                Review Later
              </button>
              <button type="submit" disabled={submittingReview} className="btn btn-primary">
                {submittingReview ? 'Submitting...' : 'Submit Verified Review'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          MODAL 2: BOOKING DETAILS, TIMELINE & REPORT ISSUE DRAWER
          ========================================================= */}
      {detailBooking && (
        <div className="modal-backdrop" onClick={() => setDetailBooking(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <div className="eyebrow">Booking #{detailBooking.bookingCode}</div>
                <h2 style={{ fontSize: '19px', fontWeight: 700, marginTop: '2px' }}>
                  Booking Timeline & Support
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="save-icon-btn"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="direct-settlement-box" style={{ marginBottom: '18px' }}>
              <ShieldCheck size={17} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ color: 'var(--ink-primary)' }}>Protected QuickRepair record.</strong>{' '}
                Personal mobile numbers remain masked. All status transitions are logged below.
              </div>
            </div>

            {detailBooking.timeline?.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <div className="eyebrow" style={{ marginBottom: '10px' }}>
                  Step-by-Step Activity Log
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
                  {detailBooking.timeline.map((ev, idx) => (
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

            {!reportOpen ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="btn-text"
                  style={{ fontSize: '13px', color: 'var(--danger)' }}
                >
                  <AlertTriangle size={14} style={{ display: 'inline', marginRight: '5px' }} />
                  Report an issue / no-show
                </button>

                <button
                  type="button"
                  onClick={() => setDetailBooking(null)}
                  className="btn btn-dark btn-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitReport}
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-stone)',
                  border: '1px solid var(--border-hairline)',
                  display: 'grid',
                  gap: '12px'
                }}
              >
                <strong style={{ fontSize: '14px' }}>Report Booking Issue to Trust Team</strong>
                <div>
                  <label className="form-label">Issue category</label>
                  <select
                    className="form-select"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                  >
                    <option value="late_arrival">Late arrival without ETA update</option>
                    <option value="no_show">Did not show up</option>
                    <option value="work_quality">Workmanship quality concern</option>
                    <option value="pricing_dispute">On-site pricing disagreement</option>
                    <option value="conduct">Unprofessional conduct</option>
                    <option value="other">Other issue</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Details</label>
                  <textarea
                    className="form-textarea"
                    style={{ minHeight: '76px' }}
                    required
                    value={reportDesc}
                    onChange={(e) => setReportDesc(e.target.value)}
                    placeholder="Describe what happened so QuickRepair Operations can investigate..."
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="btn btn-secondary btn-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="btn btn-danger btn-sm"
                  >
                    {submittingReport ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 3: RESCHEDULE BOOKING (HOMEOWNER)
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
          MODAL 4: CANCEL BOOKING CONFIRMATION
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
          MODAL 5: CREATE OR EDIT SERVICE PACKAGE (PROVIDER)
          ========================================================= */}
      {pkgModalOpen && (
        <div className="modal-backdrop" onClick={() => setPkgModalOpen(false)}>
          <form
            onSubmit={handleSavePackage}
            className="modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '19px', fontWeight: 700 }}>
                {editingPkgId ? 'Edit Service Package Rates' : 'Publish Service Package'}
              </h2>
              <button
                type="button"
                onClick={() => setPkgModalOpen(false)}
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
                  value={pkgForm.title}
                  onChange={(e) => setPkgForm({ ...pkgForm, title: e.target.value })}
                  placeholder="Complete Solar DB Panel & Breaker Inspection"
                />
              </div>

              <div>
                <label className="form-label">Scope description</label>
                <textarea
                  className="form-textarea"
                  required
                  value={pkgForm.description}
                  onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                  placeholder="Describe what tools and inspection steps are included."
                />
              </div>

              <div className="grid-3">
                <div>
                  <label className="form-label">Visit (PKR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={pkgForm.visitPrice}
                    onChange={(e) => setPkgForm({ ...pkgForm, visitPrice: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">Standard (PKR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={pkgForm.standardPrice}
                    onChange={(e) => setPkgForm({ ...pkgForm, standardPrice: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">Major (PKR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={pkgForm.majorPrice}
                    onChange={(e) => setPkgForm({ ...pkgForm, majorPrice: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setPkgModalOpen(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={savingPkg} className="btn btn-primary">
                {savingPkg
                  ? 'Saving...'
                  : editingPkgId
                    ? 'Save Rates'
                    : 'Publish Package'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
