import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback
} from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { API_BASE, apiRequest } from '../api/client';
import { useApp } from './AppContext';

const RealtimeContext = createContext(null);

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
];

export function RealtimeProvider({ children }) {
  const { user, notify } = useApp();
  const navigate = useNavigate();

  const [socket, setSocket] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState(() => new Set());
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [activeConversationId, setActiveConversationId] = useState('');

  // WebRTC Voice Call State
  const [callState, setCallState] = useState(null);
  const socketRef = useRef(null);
  const callStateRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const callTimerRef = useRef(null);
  const activeConvIdRef = useRef('');

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  useEffect(() => {
    activeConvIdRef.current = activeConversationId;
  }, [activeConversationId]);

  const cleanupMediaAndPeer = useCallback(() => {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch (_e) {
        // ignore
      }
      pcRef.current = null;
    }
    pendingCandidatesRef.current = [];
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
  }, []);

  const refreshUnreadCounts = useCallback(async () => {
    if (!user) {
      setUnreadMessagesCount(0);
      setNotifications([]);
      setUnreadNotificationsCount(0);
      return;
    }
    try {
      const [convRes, notifRes] = await Promise.all([
        apiRequest('/api/conversations'),
        apiRequest('/api/notifications')
      ]);
      setUnreadMessagesCount(convRes.totalUnread || 0);
      setNotifications(notifRes.notifications || []);
      setUnreadNotificationsCount(notifRes.unreadCount || 0);
    } catch (_err) {
      // silent fallback
    }
  }, [user]);

  const acquireLocalAudio = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        stream: null,
        warning: 'Microphone hardware unavailable — connected in protected listen-only mode.'
      };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      return { stream, warning: '' };
    } catch (_err) {
      return {
        stream: null,
        warning: 'Microphone permission not granted — connected in protected listen-only mode.'
      };
    }
  }, []);

  const createPeerConnection = useCallback(
    (callId, peerUserId) => {
      if (pcRef.current) {
        try {
          pcRef.current.close();
        } catch (_e) {
          // ignore
        }
      }
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

      pc.onicecandidate = (ev) => {
        if (ev.candidate && socketRef.current) {
          socketRef.current.emit('call:ice-candidate', {
            callId,
            targetUserId: peerUserId,
            candidate: ev.candidate
          });
        }
      };

      pc.ontrack = (ev) => {
        const [remoteStream] = ev.streams;
        if (remoteStream && remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
          remoteAudioRef.current.play().catch(() => {});
        }
      };

      pcRef.current = pc;
      return pc;
    },
    []
  );

  const startCallTimer = useCallback(() => {
    if (callTimerRef.current) clearInterval(callTimerRef.current);
    callTimerRef.current = setInterval(() => {
      setCallState((prev) => (prev ? { ...prev, seconds: (prev.seconds || 0) + 1 } : null));
    }, 1000);
  }, []);

  // Connect authenticated Socket.io session when user is logged in
  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
      setOnlineUserIds(new Set());
      setUnreadMessagesCount(0);
      setNotifications([]);
      setUnreadNotificationsCount(0);
      cleanupMediaAndPeer();
      setCallState(null);
      return;
    }

    refreshUnreadCounts();

    const token = localStorage.getItem('qrs_token');
    if (!token) return;

    const s = io(API_BASE, {
      auth: { token },
      transports: ['websocket', 'polling']
    });
    socketRef.current = s;
    setSocket(s);

    s.on('presence:list', ({ onlineUserIds: list = [] } = {}) => {
      setOnlineUserIds(new Set(list.map(String)));
    });

    s.on('presence:update', ({ userId, isOnline } = {}) => {
      if (!userId) return;
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        if (isOnline) next.add(String(userId));
        else next.delete(String(userId));
        return next;
      });
    });

    s.on('message:new', ({ conversationId, message } = {}) => {
      if (!message) return;
      const senderId = String(message.sender?._id || message.sender || '');
      const isMine = senderId === String(user._id);
      if (!isMine && String(conversationId) !== String(activeConvIdRef.current)) {
        setUnreadMessagesCount((c) => c + 1);
      }
    });

    s.on('notification:new', ({ notification } = {}) => {
      if (!notification) return;
      setNotifications((prev) => [notification, ...prev.slice(0, 39)]);
      setUnreadNotificationsCount((c) => c + 1);
    });

    // WebRTC Incoming Call & Signaling Handlers
    s.on('call:incoming', ({ callId, conversationId, caller } = {}) => {
      if (!callId || !caller) return;
      if (callStateRef.current) {
        s.emit('call:reject', { callId, conversationId });
        return;
      }
      setCallState({
        callId,
        conversationId,
        direction: 'incoming',
        status: 'ringing',
        peer: caller,
        muted: false,
        speakerOn: true,
        micWarning: '',
        seconds: 0
      });
    });

    s.on('call:accepted', async ({ callId } = {}) => {
      const curr = callStateRef.current;
      if (!curr || curr.callId !== callId) return;

      setCallState((prev) => (prev ? { ...prev, status: 'connected', seconds: 0 } : null));
      startCallTimer();

      try {
        const pc = createPeerConnection(callId, curr.peer._id);
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((tr) => {
            pc.addTrack(tr, localStreamRef.current);
          });
        } else {
          pc.addTransceiver('audio', { direction: 'recvonly' });
        }
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        s.emit('call:webrtc-offer', {
          callId,
          targetUserId: curr.peer._id,
          sdp: pc.localDescription
        });
      } catch (_err) {
        // signaling fallback keeps call session alive
      }
    });

    s.on('call:webrtc-offer', async ({ callId, fromUserId, sdp } = {}) => {
      const curr = callStateRef.current;
      if (!curr || curr.callId !== callId || !sdp) return;
      try {
        const pc = pcRef.current || createPeerConnection(callId, fromUserId);
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        for (const cand of pendingCandidatesRef.current) {
          await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
        }
        pendingCandidatesRef.current = [];

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        s.emit('call:webrtc-answer', {
          callId,
          targetUserId: fromUserId,
          sdp: pc.localDescription
        });
      } catch (_err) {
        // ignore SDP edge errors
      }
    });

    s.on('call:webrtc-answer', async ({ callId, sdp } = {}) => {
      const curr = callStateRef.current;
      if (!curr || curr.callId !== callId || !pcRef.current || !sdp) return;
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
        for (const cand of pendingCandidatesRef.current) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
        }
        pendingCandidatesRef.current = [];
      } catch (_err) {
        // ignore
      }
    });

    s.on('call:ice-candidate', async ({ callId, candidate } = {}) => {
      const curr = callStateRef.current;
      if (!curr || curr.callId !== callId || !candidate) return;
      if (pcRef.current && pcRef.current.remoteDescription) {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    });

    s.on('call:rejected', ({ callId } = {}) => {
      if (callStateRef.current?.callId !== callId) return;
      cleanupMediaAndPeer();
      setCallState(null);
      notify('Platform voice call was declined.');
    });

    s.on('call:busy', ({ callId } = {}) => {
      if (callStateRef.current?.callId !== callId) return;
      cleanupMediaAndPeer();
      setCallState(null);
      notify('User is currently on another platform call.', 'error');
    });

    s.on('call:ended', ({ callId } = {}) => {
      if (callStateRef.current?.callId !== callId) return;
      cleanupMediaAndPeer();
      setCallState(null);
      notify('Platform voice call ended.');
    });

    return () => {
      s.disconnect();
      socketRef.current = null;
      cleanupMediaAndPeer();
    };
  }, [
    user?._id,
    cleanupMediaAndPeer,
    createPeerConnection,
    notify,
    refreshUnreadCounts,
    startCallTimer
  ]);

  const startVoiceCall = useCallback(
    async ({ conversationId, peer }) => {
      if (!socketRef.current || !peer?._id || !conversationId) {
        notify('Real-time connection initializing — please try again in a moment.', 'error');
        return;
      }
      if (callStateRef.current) {
        notify('A platform voice call is already active.');
        return;
      }

      const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const { warning } = await acquireLocalAudio();

      setCallState({
        callId,
        conversationId,
        direction: 'outgoing',
        status: 'ringing',
        peer: {
          _id: peer._id,
          fullName: peer.fullName,
          avatarUrl: peer.avatarUrl,
          role: peer.role,
          profession: peer.profession
        },
        muted: false,
        speakerOn: true,
        micWarning: warning,
        seconds: 0
      });

      socketRef.current.emit('call:ring', {
        callId,
        conversationId,
        targetUserId: peer._id
      });
    },
    [acquireLocalAudio, notify]
  );

  const acceptIncomingCall = useCallback(async () => {
    const curr = callStateRef.current;
    if (!curr || !socketRef.current) return;

    const { stream, warning } = await acquireLocalAudio();
    const pc = createPeerConnection(curr.callId, curr.peer._id);
    if (stream) {
      stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }

    setCallState((prev) =>
      prev
        ? {
            ...prev,
            status: 'connected',
            micWarning: warning,
            seconds: 0
          }
        : null
    );
    startCallTimer();

    socketRef.current.emit('call:accept', {
      callId: curr.callId,
      conversationId: curr.conversationId
    });
  }, [acquireLocalAudio, createPeerConnection, startCallTimer]);

  const rejectIncomingCall = useCallback(() => {
    const curr = callStateRef.current;
    if (!curr) return;
    if (socketRef.current) {
      socketRef.current.emit('call:reject', {
        callId: curr.callId,
        conversationId: curr.conversationId
      });
    }
    cleanupMediaAndPeer();
    setCallState(null);
  }, [cleanupMediaAndPeer]);

  const endVoiceCall = useCallback(() => {
    const curr = callStateRef.current;
    if (!curr) return;
    if (socketRef.current) {
      socketRef.current.emit('call:hangup', {
        callId: curr.callId,
        conversationId: curr.conversationId,
        durationSec: curr.seconds || 0
      });
    }
    cleanupMediaAndPeer();
    setCallState(null);
  }, [cleanupMediaAndPeer]);

  const toggleMute = useCallback(() => {
    setCallState((prev) => {
      if (!prev) return null;
      const nextMuted = !prev.muted;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = !nextMuted;
        });
      }
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const toggleSpeaker = useCallback(() => {
    setCallState((prev) => {
      if (!prev) return null;
      const nextSpeaker = !prev.speakerOn;
      if (remoteAudioRef.current) {
        remoteAudioRef.current.muted = !nextSpeaker;
      }
      return { ...prev, speakerOn: nextSpeaker };
    });
  }, []);

  const markNotificationRead = useCallback(async (notifId) => {
    try {
      const res = await apiRequest(`/api/notifications/${notifId}/read`, {
        method: 'PATCH'
      });
      setNotifications((prev) =>
        prev.map((n) => (String(n._id) === String(notifId) ? { ...n, isRead: true } : n))
      );
      if (typeof res.unreadCount === 'number') {
        setUnreadNotificationsCount(res.unreadCount);
      }
    } catch (_err) {
      // ignore
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotificationsCount(0);
    } catch (_err) {
      // ignore
    }
  }, []);

  const openConversationWith = useCallback(
    async ({ participantId, bookingId } = {}) => {
      if (!user) {
        const currentPath = window.location.pathname + window.location.search;
        navigate(`/login?redirect=${encodeURIComponent(currentPath)}`);
        return null;
      }
      try {
        const res = await apiRequest('/api/conversations/start', {
          method: 'POST',
          body: { participantId, bookingId }
        });
        const convId = res.conversation?._id;
        if (convId) {
          navigate(`/messages/${convId}`);
          return res.conversation;
        }
      } catch (err) {
        notify(err.message || 'Could not open conversation', 'error');
      }
      return null;
    },
    [navigate, notify, user]
  );

  const isUserOnline = useCallback(
    (uid) => Boolean(uid && onlineUserIds.has(String(uid))),
    [onlineUserIds]
  );

  return (
    <RealtimeContext.Provider
      value={{
        socket,
        isUserOnline,
        unreadMessagesCount,
        setUnreadMessagesCount,
        refreshUnreadCounts,
        notifications,
        unreadNotificationsCount,
        markNotificationRead,
        markAllNotificationsRead,
        activeConversationId,
        setActiveConversationId,
        openConversationWith,
        callState,
        startVoiceCall,
        acceptIncomingCall,
        rejectIncomingCall,
        endVoiceCall,
        toggleMute,
        toggleSpeaker
      }}
    >
      {children}
      {/* Hidden WebRTC audio output element (no browser controls attribute!) */}
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: 'none' }} />
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error('useRealtime must be used inside RealtimeProvider');
  return ctx;
}
