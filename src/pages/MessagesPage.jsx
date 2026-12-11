import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  PhoneCall,
  PhoneMissed,
  Mic,
  Square,
  Send,
  MapPin,
  Navigation,
  Image as ImageIcon,
  Clock,
  ArrowLeft,
  ArrowUpRight,
  Search,
  ShieldCheck,
  X,
  Loader2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useRealtime } from '../context/RealtimeContext';
import { apiRequest, resolveMediaUrl, uploadMediaFile } from '../api/client';
import AudioWavePlayer from '../components/AudioWavePlayer';
import ListenButton from '../components/ListenButton';
import ProximityMap from '../components/ProximityMap';

const ETA_QUICK_OPTIONS = [
  { label: '15 min', minutes: 15, statusLabel: 'Service provider arriving in ~15 mins' },
  { label: '30 min', minutes: 30, statusLabel: 'Service provider arriving in ~30 mins' },
  { label: '45 min', minutes: 45, statusLabel: 'Service provider arriving in ~45 mins' },
  { label: '1 hr', minutes: 60, statusLabel: 'Service provider arriving in ~60 mins' },
  {
    label: 'Running 10m late',
    minutes: 25,
    statusLabel: 'Running ~10 mins late — on the way to your address'
  },
  {
    label: 'Arrived outside',
    minutes: 0,
    arrived: true,
    statusLabel: 'Service provider has arrived outside at your address'
  }
];

const QUICK_REPLIES = [
  { en: 'Please share location pin', ur: 'براہ کرم لوکیشن پن بھیج دیں' },
  { en: 'On my way', ur: 'میں راستے میں ہوں' },
  { en: 'Arrived at address', ur: 'میں پتے پر پہنچ گیا ہوں' },
  { en: 'Confirmed', ur: 'جی بکنگ کنفرم ہے' }
];

function haversineKm(lat1, lng1, lat2, lng2) {
  if (
    [lat1, lng1, lat2, lng2].some(
      (v) => typeof v !== 'number' || Number.isNaN(v)
    )
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function formatTimeShort(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export default function MessagesPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user, viewerLocation, lang, notify } = useApp();
  const {
    socket,
    isUserOnline,
    setActiveConversationId,
    refreshUnreadCounts,
    startVoiceCall
  } = useRealtime();

  const isProvider = user?.role === 'laborer' || user?.role === 'serviceProvider';

  const [threads, setThreads] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [threadSearch, setThreadSearch] = useState('');

  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [textInput, setTextInput] = useState('');
  const [sendingText, setSendingText] = useState(false);
  const [sendingEta, setSendingEta] = useState(false);
  const [showEtaStrip, setShowEtaStrip] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [lightboxImg, setLightboxImg] = useState('');
  const [typingPeerName, setTypingPeerName] = useState('');

  // Inline 1-Tap Voice Message Recorder State
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const mediaRecorderRef = useRef(null);
  const voiceChunksRef = useRef([]);
  const voiceTimerRef = useRef(null);
  const cancelVoiceRef = useRef(false);

  // Location Sharing Modal State
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [pinLat, setPinLat] = useState(viewerLocation.lat || 24.9207);
  const [pinLng, setPinLng] = useState(viewerLocation.lng || 67.0924);
  const [pinLabel, setPinLabel] = useState('');
  const [pinLandmark, setPinLandmark] = useState('');
  const [sendingLoc, setSendingLoc] = useState(false);

  const streamEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      if (streamEndRef.current) {
        streamEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    }, 40);
  }, []);

  const fetchThreads = useCallback(async () => {
    try {
      setLoadingThreads(true);
      const res = await apiRequest('/api/conversations');
      const list = res.conversations || [];
      setThreads(list);

      // On desktop (>= 901px), automatically select top conversation if none is in URL
      if (!conversationId && list.length > 0 && window.innerWidth > 900) {
        navigate(`/messages/${list[0]._id}`, { replace: true });
      }
    } catch (err) {
      notify(err.message || 'Could not load conversations', 'error');
    } finally {
      setLoadingThreads(false);
    }
  }, [conversationId, navigate, notify]);

  useEffect(() => {
    fetchThreads();
  }, [fetchThreads]);

  // Track active open conversation for unread suppression & load message history
  useEffect(() => {
    setActiveConversationId(conversationId || '');
    setTypingPeerName('');
    if (!conversationId) {
      setActiveConv(null);
      setMessages([]);
      return () => setActiveConversationId('');
    }

    let cancelled = false;
    setLoadingMessages(true);
    apiRequest(`/api/conversations/${conversationId}/messages`)
      .then((res) => {
        if (cancelled) return;
        setActiveConv(res.conversation);
        setMessages(res.messages || []);
        setThreads((prev) =>
          prev.map((t) =>
            String(t._id) === String(conversationId) ? { ...res.conversation, myUnreadCount: 0 } : t
          )
        );
        refreshUnreadCounts();
        scrollToBottom();
      })
      .catch((err) => {
        if (!cancelled) notify(err.message || 'Could not load messages', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });

    if (socket) {
      socket.emit('conversation:join', { conversationId });
    }

    return () => {
      cancelled = true;
      setActiveConversationId('');
    };
  }, [conversationId, notify, refreshUnreadCounts, scrollToBottom, setActiveConversationId, socket]);

  // Real-time Socket.io Listeners for Incoming Messages, Live ETA & Typing
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = ({ conversationId: incomingConvId, message }) => {
      if (!message) return;

      setThreads((prev) => {
        const exists = prev.some((c) => String(c._id) === String(incomingConvId));
        if (!exists) {
          fetchThreads();
          return prev;
        }
        const updated = prev.map((c) => {
          if (String(c._id) !== String(incomingConvId)) return c;
          const isCurrent = String(incomingConvId) === String(conversationId);
          const isMine = String(message.sender?._id || message.sender) === String(user?._id);
          return {
            ...c,
            lastMessageText: message.text || c.lastMessageText,
            lastMessageType: message.messageType,
            lastMessageAt: message.createdAt || new Date().toISOString(),
            myUnreadCount: isCurrent || isMine ? 0 : (c.myUnreadCount || 0) + 1
          };
        });
        return updated.sort(
          (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0)
        );
      });

      if (String(incomingConvId) === String(conversationId)) {
        setMessages((prev) => {
          if (prev.some((m) => String(m._id) === String(message._id))) return prev;
          return [...prev, message];
        });
        scrollToBottom();

        if (String(message.sender?._id || message.sender) !== String(user?._id)) {
          apiRequest(`/api/conversations/${conversationId}/read`, { method: 'PATCH' })
            .then(() => refreshUnreadCounts())
            .catch(() => {});
        }
      }
    };

    const handleEtaUpdated = ({ conversationId: etaConvId, activeEta }) => {
      setThreads((prev) =>
        prev.map((c) => (String(c._id) === String(etaConvId) ? { ...c, activeEta } : c))
      );
      if (String(etaConvId) === String(conversationId)) {
        setActiveConv((prev) => (prev ? { ...prev, activeEta } : prev));
      }
    };

    const handleTyping = ({ conversationId: typConvId, userId, fullName, isTyping }) => {
      if (String(typConvId) === String(conversationId) && String(userId) !== String(user?._id)) {
        setTypingPeerName(isTyping ? fullName || 'Counterpart' : '');
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('eta:updated', handleEtaUpdated);
    socket.on('typing:update', handleTyping);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('eta:updated', handleEtaUpdated);
      socket.off('typing:update', handleTyping);
    };
  }, [conversationId, fetchThreads, refreshUnreadCounts, scrollToBottom, socket, user?._id]);

  // Cleanup recorder on unmount
  useEffect(() => {
    return () => {
      if (voiceTimerRef.current) clearInterval(voiceTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        cancelVoiceRef.current = true;
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const counterpart = useMemo(() => {
    if (!activeConv) return null;
    return (
      activeConv.counterpart ||
      (activeConv.participants || []).find((p) => String(p._id) !== String(user?._id)) ||
      null
    );
  }, [activeConv, user?._id]);

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((c) => {
      const peer = c.counterpart || {};
      return (
        (peer.fullName || '').toLowerCase().includes(q) ||
        (peer.profession || '').toLowerCase().includes(q) ||
        (c.linkedBooking?.bookingCode || '').toLowerCase().includes(q) ||
        (c.lastMessageText || '').toLowerCase().includes(q)
      );
    });
  }, [threads, threadSearch]);

  const sendMessagePayload = async (payload) => {
    if (!conversationId) return null;
    const res = await apiRequest(`/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: payload
    });
    const sent = res.message;
    setMessages((prev) => {
      if (prev.some((m) => String(m._id) === String(sent._id))) return prev;
      return [...prev, sent];
    });
    if (res.conversation) {
      setActiveConv(res.conversation);
      setThreads((prev) =>
        prev
          .map((t) => (String(t._id) === String(conversationId) ? res.conversation : t))
          .sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0))
      );
    }
    scrollToBottom();
    return sent;
  };

  const handleSendText = async (e, overrideText) => {
    if (e) e.preventDefault();
    const content = (overrideText !== undefined ? overrideText : textInput).trim();
    if (!content || !conversationId) return;

    try {
      setSendingText(true);
      if (overrideText === undefined) setTextInput('');
      if (socket && counterpart?._id) {
        socket.emit('typing:stop', {
          conversationId,
          recipientId: counterpart._id
        });
      }
      await sendMessagePayload({ messageType: 'text', text: content });
    } catch (err) {
      notify(err.message || 'Could not send message', 'error');
    } finally {
      setSendingText(false);
    }
  };

  const handleTextInputChange = (val) => {
    setTextInput(val);
    if (!socket || !conversationId || !counterpart?._id) return;
    socket.emit('typing:start', {
      conversationId,
      recipientId: counterpart._id
    });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', {
        conversationId,
        recipientId: counterpart._id
      });
    }, 1800);
  };

  // 1-Tap Inline Voice Message Recorder
  const startVoiceNote = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      notify('Microphone recording is not supported on this device.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      voiceChunksRef.current = [];
      cancelVoiceRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (voiceTimerRef.current) clearInterval(voiceTimerRef.current);
        const recordedDuration = voiceSeconds;
        setRecordingVoice(false);

        if (cancelVoiceRef.current || voiceChunksRef.current.length === 0) {
          voiceChunksRef.current = [];
          return;
        }

        const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(voiceChunksRef.current, { type: mimeType || 'audio/webm' });
        try {
          setUploadingVoice(true);
          const up = await uploadMediaFile('audio', blob, `chat-voice.${ext}`);
          await sendMessagePayload({
            messageType: 'voice',
            mediaUrl: up.url,
            audioDurationSec: Math.max(1, recordedDuration),
            text: 'Voice message'
          });
        } catch (err) {
          notify(err.message || 'Could not send voice message', 'error');
        } finally {
          setUploadingVoice(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setVoiceSeconds(0);
      setRecordingVoice(true);
      voiceTimerRef.current = setInterval(() => {
        setVoiceSeconds((prev) => {
          if (prev + 1 >= 45) {
            recorder.stop();
            return 45;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (_err) {
      notify('Microphone permission declined — you can send text or quick replies instead.', 'error');
    }
  };

  const stopAndSendVoiceNote = () => {
    cancelVoiceRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const cancelVoiceNote = () => {
    cancelVoiceRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      setRecordingVoice(false);
    }
  };

  // Photo Upload Handler
  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !conversationId) return;
    try {
      setUploadingImage(true);
      const up = await uploadMediaFile('image', file, file.name);
      await sendMessagePayload({
        messageType: 'image',
        mediaUrl: up.url,
        text: 'Shared on-site photo'
      });
    } catch (err) {
      notify(err.message || 'Photo upload failed', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  // Location Pin Modal Open & Send
  const openLocationModal = () => {
    const linkedCoords = activeConv?.linkedBooking?.clientLocation?.coordinates;
    if (Array.isArray(linkedCoords) && linkedCoords.length === 2) {
      setPinLng(linkedCoords[0]);
      setPinLat(linkedCoords[1]);
    } else {
      setPinLat(viewerLocation.lat || 24.9207);
      setPinLng(viewerLocation.lng || 67.0924);
    }
    setPinLabel(
      activeConv?.linkedBooking?.addressLine
        ? `${activeConv.linkedBooking.addressLine}, ${activeConv.linkedBooking.area}`
        : `${user?.addressLine ? `${user.addressLine}, ` : ''}${viewerLocation.area}, ${viewerLocation.city}`
    );
    setPinLandmark(activeConv?.linkedBooking?.landmark || '');
    setLocModalOpen(true);
  };

  const handleUseBrowserGpsForPin = () => {
    if (!navigator.geolocation) {
      notify('GPS not supported on this browser — tap anywhere on the map to adjust pin.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPinLat(Math.round(pos.coords.latitude * 10000) / 10000);
        setPinLng(Math.round(pos.coords.longitude * 10000) / 10000);
        notify('Live GPS coordinates captured.');
      },
      () => notify('GPS permission declined — tap on the map below to set your pin.', 'error'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSendLocationPin = async (e) => {
    e.preventDefault();
    if (!conversationId) return;
    try {
      setSendingLoc(true);
      await sendMessagePayload({
        messageType: 'location',
        text: pinLabel.trim() || 'Pinned Service Location',
        locationPin: {
          lat: Number(pinLat),
          lng: Number(pinLng),
          addressLabel: pinLabel.trim() || `${viewerLocation.area}, ${viewerLocation.city}`,
          landmark: pinLandmark.trim()
        }
      });
      setLocModalOpen(false);
      notify('Location pin shared in conversation.');
    } catch (err) {
      notify(err.message || 'Could not share location pin', 'error');
    } finally {
      setSendingLoc(false);
    }
  };

  // 1-Tap Live ETA Chip Dispatch
  const handleSendEtaChip = async (opt) => {
    if (!conversationId) return;
    try {
      setSendingEta(true);
      const res = await apiRequest(`/api/conversations/${conversationId}/eta`, {
        method: 'POST',
        body: {
          minutes: opt.minutes,
          arrived: Boolean(opt.arrived),
          statusLabel: opt.statusLabel
        }
      });
      if (res.conversation) {
        setActiveConv(res.conversation);
      }
      if (res.message) {
        setMessages((prev) => {
          if (prev.some((m) => String(m._id) === String(res.message._id))) return prev;
          return [...prev, res.message];
        });
        scrollToBottom();
      }
      notify(`Live ETA updated: ${opt.label}`);
    } catch (err) {
      notify(err.message || 'Could not update ETA', 'error');
    } finally {
      setSendingEta(false);
    }
  };

  const hasActiveEta =
    activeConv?.activeEta &&
    (activeConv.activeEta.minutes > 0 || Boolean(activeConv.activeEta.statusText));

  const peerOnline = counterpart ? isUserOnline(counterpart._id) : false;

  return (
    <div className="qrs-container messages-page-wrap">
      <div
        className={`messages-shell ${
          conversationId ? 'mobile-chat-open' : 'mobile-list-open'
        }`}
      >
        {/* =========================================================
            LEFT PANE: INBOX THREADS LIST
            ========================================================= */}
        <aside className="messages-sidebar">
          <div style={{ padding: '16px 18px 14px', borderBottom: '1px solid var(--border-hairline)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h1 style={{ fontSize: '19px', fontWeight: 700 }}>Messages</h1>
              <span style={{ fontSize: '12px', color: 'var(--ink-tertiary)', fontWeight: 500 }}>
                Numbers private
              </span>
            </div>

            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                color="var(--ink-tertiary)"
                style={{ position: 'absolute', left: '12px', top: '12px' }}
              />
              <input
                type="text"
                value={threadSearch}
                onChange={(e) => setThreadSearch(e.target.value)}
                placeholder="Filter conversations..."
                className="form-input"
                style={{ minHeight: '38px', height: '38px', padding: '0 12px 0 34px', fontSize: '13px' }}
              />
            </div>
          </div>

          <div className="messages-thread-list">
            {loadingThreads ? (
              <div style={{ padding: '16px', display: 'grid', gap: '12px' }}>
                {[1, 2, 3].map((n) => (
                  <div key={n} className="skeleton" style={{ height: '64px' }} />
                ))}
              </div>
            ) : filteredThreads.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', marginBottom: '14px' }}>
                  No conversations yet. Open any service provider profile or booking to message securely on QuickRepair.
                </p>
                <Link to="/explore" className="btn btn-secondary btn-sm">
                  Browse Service Providers
                </Link>
              </div>
            ) : (
              filteredThreads.map((conv) => {
                const peer = conv.counterpart || {};
                const online = isUserOnline(peer._id);
                const selected = String(conv._id) === String(conversationId);
                return (
                  <button
                    key={conv._id}
                    type="button"
                    onClick={() => navigate(`/messages/${conv._id}`)}
                    className={`thread-row-btn ${selected ? 'active' : ''}`}
                  >
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <img
                        src={resolveMediaUrl(peer.avatarUrl)}
                        alt={peer.fullName || 'Member'}
                        width="44"
                        height="44"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/brand/default-avatar.svg';
                        }}
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          background: 'var(--bg-muted)'
                        }}
                      />
                      <span
                        className={`ustad-online-ring ${online ? '' : 'offline'}`}
                        style={{ width: '11px', height: '11px' }}
                      />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', minWidth: 0 }}>
                          <strong
                            style={{
                              fontSize: '14px',
                              fontWeight: conv.myUnreadCount > 0 ? 700 : 600,
                              color: 'var(--ink-primary)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {peer.fullName || 'QuickRepair Member'}
                          </strong>
                          {peer.verification?.isIdentityVerified && (
                            <CheckCircle2 size={13} color="var(--accent)" style={{ flexShrink: 0 }} />
                          )}
                        </div>
                        <span style={{ fontSize: '11.5px', color: 'var(--ink-faint)', flexShrink: 0 }}>
                          {formatTimeShort(conv.lastMessageAt)}
                        </span>
                      </div>

                      {conv.linkedBooking?.bookingCode && (
                        <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--ink-secondary)', marginTop: '2px' }}>
                          #{conv.linkedBooking.bookingCode} · {conv.linkedBooking.packageName}
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginTop: '3px' }}>
                        <span
                          style={{
                            fontSize: '12.8px',
                            color: conv.myUnreadCount > 0 ? 'var(--ink-primary)' : 'var(--ink-tertiary)',
                            fontWeight: conv.myUnreadCount > 0 ? 600 : 400,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {conv.lastMessageText}
                        </span>
                        {conv.myUnreadCount > 0 && (
                          <span className="nav-unread-badge">{conv.myUnreadCount}</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* =========================================================
            RIGHT PANE: ACTIVE PROTECTED CONVERSATION
            ========================================================= */}
        <section className="messages-main">
          {!conversationId || (!activeConv && !loadingMessages) ? (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '32px',
                textAlign: 'center'
              }}
            >
              <ShieldCheck size={30} color="var(--accent)" style={{ marginBottom: '12px' }} />
              <h2 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '6px' }}>
                Protected QuickRepair Workspace
              </h2>
              <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', maxWidth: '400px' }}>
                Select a conversation on the left to send messages, voice notes, location pins, live ETAs, or place an encrypted in-app voice call without exposing personal numbers.
              </p>
            </div>
          ) : loadingMessages && !activeConv ? (
            <div style={{ padding: '24px' }}>
              <div className="skeleton" style={{ height: '380px' }} />
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="chat-header-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0, flex: 1 }}>
                  <button
                    type="button"
                    onClick={() => navigate('/messages')}
                    className="btn btn-secondary btn-sm chat-mobile-back"
                    aria-label="Back to inbox"
                    style={{ padding: '6px 9px', minHeight: '34px', flexShrink: 0 }}
                  >
                    <ArrowLeft size={15} />
                  </button>

                  <img
                    src={resolveMediaUrl(counterpart?.avatarUrl)}
                    alt={counterpart?.fullName || 'Counterpart'}
                    width="38"
                    height="38"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/brand/default-avatar.svg';
                    }}
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      flexShrink: 0,
                      background: 'var(--bg-muted)'
                    }}
                  />

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
                      {counterpart?.role === 'laborer' ? (
                        <Link
                          to={`/provider/${counterpart._id}`}
                          style={{
                            fontWeight: 700,
                            fontSize: '15px',
                            color: 'var(--ink-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {counterpart.fullName}
                        </Link>
                      ) : (
                        <strong
                          style={{
                            fontWeight: 700,
                            fontSize: '15px',
                            color: 'var(--ink-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {counterpart?.fullName || 'QuickRepair Member'}
                        </strong>
                      )}
                      {counterpart?.verification?.isIdentityVerified && (
                        <CheckCircle2 size={14} color="var(--accent)" style={{ flexShrink: 0 }} />
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '12px',
                        color: 'var(--ink-tertiary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      <span
                        className={`live-dot ${peerOnline ? '' : 'offline'}`}
                        style={{ width: '7px', height: '7px', flexShrink: 0 }}
                      />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {peerOnline ? 'Online now' : 'Protected chat'}
                        {activeConv?.linkedBooking?.bookingCode
                          ? ` · #${activeConv.linkedBooking.bookingCode}`
                          : ''}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  {activeConv?.linkedBooking && (
                    <Link
                      to={`/dashboard?highlight=${activeConv.linkedBooking._id}`}
                      className="status-pill-quiet chat-header-booking-chip"
                      title="Open linked booking in dashboard"
                    >
                      <strong>#{activeConv.linkedBooking.bookingCode}</strong>
                      <ArrowUpRight size={13} />
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      startVoiceCall({
                        conversationId: activeConv._id,
                        peer: counterpart
                      })
                    }
                    className="btn btn-primary btn-sm"
                    style={{ minHeight: '36px', padding: '0 13px' }}
                  >
                    <PhoneCall size={14} />
                    <span className="chat-call-label-desktop">Voice Call</span>
                  </button>
                </div>
              </div>

              {/* Pinned Live ETA Countdown Banner */}
              {hasActiveEta && (
                <div className="chat-pinned-eta">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                    <span className="live-dot" />
                    <span>{activeConv.activeEta.statusText}</span>
                    {activeConv.activeEta.minutes > 0 && activeConv.activeEta.expectedArrivalAt && (
                      <span style={{ fontWeight: 400, color: 'var(--ink-secondary)' }}>
                        · Expected {formatTimeShort(activeConv.activeEta.expectedArrivalAt)}
                      </span>
                    )}
                  </div>

                  {activeConv.linkedBooking && (
                    <Link
                      to={`/dashboard?highlight=${activeConv.linkedBooking._id}`}
                      style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--ink-primary)' }}
                    >
                      Booking #{activeConv.linkedBooking.bookingCode} →
                    </Link>
                  )}
                </div>
              )}

              {/* Message Stream */}
              <div className="chat-stream">
                <div
                  style={{
                    alignSelf: 'center',
                    fontSize: '12px',
                    color: 'var(--ink-tertiary)',
                    background: 'var(--bg-stone)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 'var(--radius-pill)',
                    padding: '5px 14px',
                    textAlign: 'center'
                  }}
                >
                  Personal mobile numbers stay private. Use QuickRepair chat, voice notes, call & location pins.
                </div>

                {messages.map((msg) => {
                  const senderId = String(msg.sender?._id || msg.sender || '');
                  const isMine = senderId === String(user?._id);

                  if (msg.messageType === 'eta_update') {
                    return (
                      <div key={msg._id} className="msg-row system-card">
                        <div className="msg-system-pill">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                            <Navigation size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
                            <div>
                              <strong style={{ fontWeight: 600 }}>{msg.text}</strong>
                              {msg.etaUpdate?.expectedArrivalAt && msg.etaUpdate?.minutes > 0 && (
                                <span style={{ color: 'var(--ink-tertiary)', marginLeft: '6px', fontSize: '12px' }}>
                                  (Expected {formatTimeShort(msg.etaUpdate.expectedArrivalAt)})
                                </span>
                              )}
                            </div>
                          </div>
                          <span style={{ fontSize: '11.5px', color: 'var(--ink-faint)', whiteSpace: 'nowrap' }}>
                            {formatTimeShort(msg.createdAt)}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  if (msg.messageType === 'call_log') {
                    const missed =
                      msg.callLog?.status === 'missed' || msg.callLog?.status === 'declined';
                    return (
                      <div key={msg._id} className="msg-row system-card">
                        <div className="msg-system-pill">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                            {missed ? (
                              <PhoneMissed size={15} color="var(--danger)" />
                            ) : (
                              <PhoneCall size={15} color="var(--accent)" />
                            )}
                            <div>
                              <strong style={{ fontWeight: 600 }}>{msg.text}</strong>
                              <div style={{ fontSize: '11.5px', color: 'var(--ink-tertiary)' }}>
                                Encrypted in-app audio · {formatTimeShort(msg.createdAt)}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              startVoiceCall({
                                conversationId: activeConv._id,
                                peer: counterpart
                              })
                            }
                            className="btn btn-secondary btn-sm"
                          >
                            Call Again
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (msg.messageType === 'location' && msg.locationPin) {
                    const pin = msg.locationPin;
                    const distKm = haversineKm(
                      viewerLocation.lat,
                      viewerLocation.lng,
                      Number(pin.lat),
                      Number(pin.lng)
                    );
                    const gmapsHref = `https://www.google.com/maps/dir/?api=1&destination=${pin.lat},${pin.lng}`;

                    return (
                      <div key={msg._id} className={`msg-row ${isMine ? 'mine' : 'theirs'}`}>
                        <div className="msg-location-card">
                          <ProximityMap
                            centerLat={Number(pin.lat)}
                            centerLng={Number(pin.lng)}
                            radiusKm={0}
                            height="135px"
                          />
                          <div style={{ padding: '12px 14px' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontWeight: 600, fontSize: '13.5px' }}>
                              <MapPin size={15} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
                              <span>{pin.addressLabel || 'Pinned Service Address'}</span>
                            </div>
                            {pin.landmark && (
                              <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', marginTop: '3px' }}>
                                Landmark: {pin.landmark}
                              </div>
                            )}
                            {typeof distKm === 'number' && (
                              <div style={{ fontSize: '12px', color: 'var(--ink-tertiary)', marginTop: '4px' }}>
                                {distKm} km from your current area pin
                              </div>
                            )}
                            <a
                              href={gmapsHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-secondary btn-sm"
                              style={{ width: '100%', marginTop: '10px' }}
                            >
                              <Navigation size={13} color="var(--accent)" />
                              <span>Open Turn-by-Turn Map Directions</span>
                            </a>
                          </div>
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--ink-faint)', marginTop: '4px' }}>
                          {formatTimeShort(msg.createdAt)}
                        </span>
                      </div>
                    );
                  }

                  if (msg.messageType === 'voice') {
                    return (
                      <div key={msg._id} className={`msg-row ${isMine ? 'mine' : 'theirs'}`}>
                        <div style={{ width: 'min(300px, 78vw)' }}>
                          <AudioWavePlayer
                            src={msg.mediaUrl}
                            compact
                            label={`Voice message${
                              msg.audioDurationSec ? ` (${msg.audioDurationSec}s)` : ''
                            }`}
                          />
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--ink-faint)', marginTop: '4px' }}>
                          {formatTimeShort(msg.createdAt)}
                        </span>
                      </div>
                    );
                  }

                  if (msg.messageType === 'image') {
                    return (
                      <div key={msg._id} className={`msg-row ${isMine ? 'mine' : 'theirs'}`}>
                        <div
                          style={{
                            borderRadius: '12px',
                            overflow: 'hidden',
                            border: '1px solid var(--border-hairline)',
                            maxWidth: '250px',
                            background: 'var(--bg-stone)'
                          }}
                        >
                          <img
                            src={resolveMediaUrl(msg.mediaUrl)}
                            alt={msg.text || 'Shared photo'}
                            onClick={() => setLightboxImg(resolveMediaUrl(msg.mediaUrl))}
                            style={{
                              width: '100%',
                              maxHeight: '220px',
                              objectFit: 'cover',
                              cursor: 'zoom-in',
                              display: 'block'
                            }}
                          />
                          {msg.text && msg.text !== 'Shared on-site photo' && (
                            <div style={{ padding: '8px 11px', fontSize: '13px', color: 'var(--ink-primary)' }}>
                              {msg.text}
                            </div>
                          )}
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--ink-faint)', marginTop: '4px' }}>
                          {formatTimeShort(msg.createdAt)}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div key={msg._id} className={`msg-row ${isMine ? 'mine' : 'theirs'}`}>
                      <div className="msg-bubble">{msg.text}</div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginTop: '4px'
                        }}
                      >
                        <span style={{ fontSize: '11px', color: 'var(--ink-faint)' }}>
                          {formatTimeShort(msg.createdAt)}
                        </span>
                        {msg.text && <ListenButton text={msg.text} />}
                      </div>
                    </div>
                  );
                })}

                {typingPeerName && (
                  <div style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)', fontStyle: 'italic' }}>
                    {typingPeerName} is typing...
                  </div>
                )}

                <div ref={streamEndRef} />
              </div>

              {/* 1-Tap Live ETA Chips Row (Always visible for Service Providers, or toggled via ETA button) */}
              {(isProvider || showEtaStrip) && (
                <div className="chat-quick-strip" style={{ background: 'var(--bg-stone)' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--ink-secondary)', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} color="var(--accent)" />
                    <span>Live ETA:</span>
                  </span>
                  {ETA_QUICK_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={sendingEta}
                      onClick={() => handleSendEtaChip(opt)}
                      className="quick-chip-btn eta-chip"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Bilingual Quick-Reply Chips */}
              <div className="chat-quick-strip">
                {QUICK_REPLIES.map((qr) => {
                  const label = lang === 'ur' ? qr.ur : qr.en;
                  return (
                    <button
                      key={qr.en}
                      type="button"
                      disabled={sendingText}
                      onClick={() => handleSendText(null, label)}
                      className="quick-chip-btn"
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Field-Friendly Bottom Composer Bar */}
              <div className="chat-composer-bar">
                {recordingVoice ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '8px 14px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-stone)',
                      border: '1px solid var(--ink-primary)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px', fontWeight: 600, fontSize: '13.5px' }}>
                      <span className="live-dot" style={{ background: 'var(--danger)' }} />
                      <span>Recording voice message · {voiceSeconds}s / 45s</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={cancelVoiceNote}
                        className="btn btn-secondary btn-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={stopAndSendVoiceNote}
                        className="btn btn-primary btn-sm"
                      >
                        <Square size={13} />
                        <span>Send Voice</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSendText}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}
                  >
                    {/* 1-Tap Voice Note Recorder Trigger */}
                    <button
                      type="button"
                      disabled={uploadingVoice}
                      onClick={startVoiceNote}
                      className="btn btn-secondary btn-sm"
                      title="Record a voice message"
                      style={{ minHeight: '42px', padding: '0 12px' }}
                    >
                      {uploadingVoice ? (
                        <Loader2 size={15} />
                      ) : (
                        <Mic size={15} color="var(--accent)" />
                      )}
                      <span>Voice</span>
                    </button>

                    {/* 1-Tap Location Pin Trigger */}
                    <button
                      type="button"
                      onClick={openLocationModal}
                      className="btn btn-secondary btn-sm"
                      title="Share GPS location pin"
                      style={{ minHeight: '42px', padding: '0 12px' }}
                    >
                      <MapPin size={15} color="var(--accent)" />
                      <span>Share Location</span>
                    </button>

                    {/* Photo Upload Trigger */}
                    <label
                      className="btn btn-secondary btn-sm"
                      title="Upload fault or work photo"
                      style={{ minHeight: '42px', padding: '0 11px', cursor: 'pointer' }}
                    >
                      <ImageIcon size={15} />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageSelect}
                        disabled={uploadingImage}
                        style={{ display: 'none' }}
                      />
                    </label>

                    {!isProvider && (
                      <button
                        type="button"
                        onClick={() => setShowEtaStrip((s) => !s)}
                        className="btn btn-secondary btn-sm"
                        title="Toggle ETA quick chips"
                        style={{ minHeight: '42px', padding: '0 11px' }}
                      >
                        <Clock size={15} />
                        <span>ETA</span>
                      </button>
                    )}

                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => handleTextInputChange(e.target.value)}
                      placeholder={
                        lang === 'ur'
                          ? 'پیغام لکھیں یا اوپر وائس / لوکیشن بٹن دبائیں...'
                          : 'Write a message, or send a voice note / location pin...'
                      }
                      className="form-input"
                      style={{ flex: '1 1 180px', minHeight: '42px', height: '42px' }}
                    />

                    <button
                      type="submit"
                      disabled={sendingText || !textInput.trim()}
                      className="btn btn-primary"
                      style={{ minHeight: '42px', padding: '0 18px' }}
                    >
                      <Send size={15} />
                      <span>Send</span>
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* =========================================================
          MODAL: SHARE EXACT LOCATION PIN
          ========================================================= */}
      {locModalOpen && (
        <div className="modal-backdrop" onClick={() => setLocModalOpen(false)}>
          <form
            onSubmit={handleSendLocationPin}
            className="modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <div className="eyebrow">Protected Location Sharing</div>
                <h2 style={{ fontSize: '19px', fontWeight: 700 }}>Share Doorstep Map Pin</h2>
              </div>
              <button
                type="button"
                onClick={() => setLocModalOpen(false)}
                className="save-icon-btn"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '13px', color: 'var(--ink-tertiary)' }}>
                Click anywhere on the street map or tap GPS:
              </span>
              <button
                type="button"
                onClick={handleUseBrowserGpsForPin}
                className="btn btn-secondary btn-sm"
              >
                <Navigation size={13} color="var(--accent)" />
                <span>Use Current GPS</span>
              </button>
            </div>

            <ProximityMap
              centerLat={pinLat}
              centerLng={pinLng}
              height="195px"
              selectable
              onSelectCoords={({ lat, lng }) => {
                setPinLat(lat);
                setPinLng(lng);
              }}
            />

            <div style={{ display: 'grid', gap: '14px', margin: '16px 0 20px' }}>
              <div>
                <label className="form-label">Address label</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={pinLabel}
                  onChange={(e) => setPinLabel(e.target.value)}
                  placeholder="House B-42, Street 4, Gulshan-e-Iqbal"
                />
              </div>
              <div>
                <label className="form-label">Nearby landmark (optional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={pinLandmark}
                  onChange={(e) => setPinLandmark(e.target.value)}
                  placeholder="Near neighborhood mosque or corner park"
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setLocModalOpen(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={sendingLoc} className="btn btn-primary">
                <MapPin size={15} />
                <span>{sendingLoc ? 'Sharing...' : 'Send Location Pin'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          MODAL: PHOTO LIGHTBOX PREVIEW
          ========================================================= */}
      {lightboxImg && (
        <div className="modal-backdrop" onClick={() => setLightboxImg('')}>
          <div
            style={{ position: 'relative', maxWidth: '90vw', maxHeight: '88vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImg('')}
              className="btn btn-dark btn-sm"
              style={{ position: 'absolute', top: '12px', right: '12px' }}
            >
              <X size={16} />
              <span>Close</span>
            </button>
            <img
              src={lightboxImg}
              alt="Full preview"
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
