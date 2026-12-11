const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

// Strictly exclude phoneNumber and email everywhere in communication & presence payloads
const SAFE_PARTICIPANT_FIELDS =
  'fullName avatarUrl role profession primaryTrade city area isAvailableNow credibility verification lastSeenAt location';

let ioInstance = null;
const onlineSocketsByUser = new Map(); // userId -> Set<socketId>
const activeCalls = new Map(); // callId -> { callId, conversationId, callerId, calleeId, status, startedAt, connectedAt }

function isUserOnline(userId) {
  if (!userId) return false;
  const set = onlineSocketsByUser.get(String(userId));
  return Boolean(set && set.size > 0);
}

function getOnlineUserIds() {
  return Array.from(onlineSocketsByUser.keys());
}

function emitToUser(userId, eventName, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(eventName, payload);
}

function emitToUsers(userIds, eventName, payload) {
  if (!ioInstance || !Array.isArray(userIds)) return;
  const unique = Array.from(new Set(userIds.map((id) => String(id))));
  unique.forEach((uid) => {
    ioInstance.to(`user:${uid}`).emit(eventName, payload);
  });
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins > 0) return `${mins}m ${rem}s`;
  return `${rem}s`;
}

async function createAndEmitNotification({
  recipientId,
  actorId = null,
  type = 'new_message',
  title,
  body = '',
  linkUrl = '/dashboard'
}) {
  if (!recipientId || (actorId && String(recipientId) === String(actorId))) {
    return null;
  }
  const created = await Notification.create({
    recipient: recipientId,
    actor: actorId,
    type,
    title,
    body,
    linkUrl,
    isRead: false
  });
  const populated = await Notification.findById(created._id)
    .populate('actor', SAFE_PARTICIPANT_FIELDS)
    .lean();

  emitToUser(recipientId, 'notification:new', { notification: populated });
  return populated;
}

async function recordCallLogMessage({
  conversationId,
  initiatedBy,
  status = 'completed',
  durationSec = 0
}) {
  if (!conversationId || !initiatedBy) return null;
  const conv = await Conversation.findById(conversationId);
  if (!conv) return null;

  const summaryText =
    status === 'completed'
      ? `Platform Voice Call · ${formatDuration(durationSec)}`
      : status === 'declined'
        ? 'Declined Platform Voice Call'
        : 'Missed Platform Voice Call';

  const msg = await Message.create({
    conversation: conv._id,
    sender: initiatedBy,
    messageType: 'call_log',
    text: summaryText,
    callLog: {
      status,
      durationSec: status === 'completed' ? Math.max(1, Number(durationSec) || 1) : 0,
      initiatedBy
    },
    readBy: [initiatedBy]
  });

  conv.lastMessageText = summaryText;
  conv.lastMessageType = 'call_log';
  conv.lastMessageAt = new Date();

  const participantIds = (conv.participants || []).map((id) => String(id));
  if (status === 'missed') {
    for (const pid of participantIds) {
      if (pid !== String(initiatedBy)) {
        const curr = conv.unreadCounts.get(pid) || 0;
        conv.unreadCounts.set(pid, curr + 1);
      }
    }
  }
  await conv.save();

  const populatedMsg = await Message.findById(msg._id)
    .populate('sender', SAFE_PARTICIPANT_FIELDS)
    .lean();

  emitToUsers(participantIds, 'message:new', {
    conversationId: String(conv._id),
    message: populatedMsg
  });

  if (status === 'missed') {
    const callerDoc = await User.findById(initiatedBy).select('fullName').lean();
    for (const pid of participantIds) {
      if (pid !== String(initiatedBy)) {
        await createAndEmitNotification({
          recipientId: pid,
          actorId: initiatedBy,
          type: 'missed_call',
          title: `Missed platform voice call from ${callerDoc?.fullName || 'QuickRepair Member'}`,
          body: 'Return the call or send a voice note inside your protected conversation.',
          linkUrl: `/messages/${conv._id}`
        });
      }
    }
  }

  return populatedMsg;
}

function initSocketServer(httpServer, allowedOrigins = []) {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, cb) => {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          /^http:\/\/localhost:\d+$/.test(origin)
        ) {
          return cb(null, true);
        }
        return cb(null, true);
      },
      credentials: true
    }
  });

  io.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '') ||
        socket.handshake.query?.token;

      if (!rawToken) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(rawToken, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select(SAFE_PARTICIPANT_FIELDS).lean();
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      socket.userId = String(user._id);
      return next();
    } catch (_err) {
      return next(new Error('Invalid socket session token'));
    }
  });

  io.on('connection', async (socket) => {
    const uid = socket.userId;
    socket.join(`user:${uid}`);

    if (!onlineSocketsByUser.has(uid)) {
      onlineSocketsByUser.set(uid, new Set());
    }
    onlineSocketsByUser.get(uid).add(socket.id);

    const now = new Date();
    User.findByIdAndUpdate(uid, { $set: { lastSeenAt: now } }).catch(() => {});

    // Send initial online roster to the newly connected client
    socket.emit('presence:list', { onlineUserIds: getOnlineUserIds() });

    // Broadcast live presence update
    io.emit('presence:update', {
      userId: uid,
      isOnline: true,
      lastSeenAt: now.toISOString()
    });

    // Optional room subscription & typing indicators
    socket.on('conversation:join', ({ conversationId } = {}) => {
      if (conversationId) socket.join(`conv:${conversationId}`);
    });

    socket.on('typing:start', ({ conversationId, recipientId } = {}) => {
      if (conversationId && recipientId) {
        emitToUser(recipientId, 'typing:update', {
          conversationId,
          userId: uid,
          fullName: socket.user.fullName,
          isTyping: true
        });
      }
    });

    socket.on('typing:stop', ({ conversationId, recipientId } = {}) => {
      if (conversationId && recipientId) {
        emitToUser(recipientId, 'typing:update', {
          conversationId,
          userId: uid,
          isTyping: false
        });
      }
    });

    // =========================================================
    // WEBRTC IN-APP VOICE CALL SIGNALING (ZERO PHONE NUMBERS!)
    // =========================================================
    socket.on('call:ring', async ({ callId, conversationId, targetUserId } = {}, ack) => {
      try {
        if (!callId || !conversationId || !targetUserId) return;
        const conv = await Conversation.findById(conversationId).lean();
        if (!conv) return;

        const participantIds = (conv.participants || []).map(String);
        if (!participantIds.includes(uid) || !participantIds.includes(String(targetUserId))) {
          return;
        }

        // Check if target user is already on another active call
        const targetBusy = Array.from(activeCalls.values()).some(
          (c) =>
            c.callerId === String(targetUserId) || c.calleeId === String(targetUserId)
        );
        if (targetBusy) {
          socket.emit('call:busy', { callId, conversationId });
          if (typeof ack === 'function') ack({ status: 'busy' });
          return;
        }

        activeCalls.set(callId, {
          callId,
          conversationId: String(conversationId),
          callerId: uid,
          calleeId: String(targetUserId),
          status: 'ringing',
          startedAt: new Date(),
          connectedAt: null
        });

        emitToUser(targetUserId, 'call:incoming', {
          callId,
          conversationId: String(conversationId),
          caller: {
            _id: socket.user._id,
            fullName: socket.user.fullName,
            avatarUrl: socket.user.avatarUrl,
            role: socket.user.role,
            profession: socket.user.profession
          }
        });

        if (typeof ack === 'function') {
          ack({ status: 'ringing', targetOnline: isUserOnline(targetUserId) });
        }
      } catch (_err) {
        if (typeof ack === 'function') ack({ status: 'error' });
      }
    });

    socket.on('call:accept', ({ callId, conversationId } = {}) => {
      const call = activeCalls.get(callId);
      if (!call) return;
      call.status = 'connected';
      call.connectedAt = new Date();
      emitToUser(call.callerId, 'call:accepted', {
        callId,
        conversationId: conversationId || call.conversationId,
        acceptedBy: uid
      });
    });

    socket.on('call:reject', async ({ callId, conversationId } = {}) => {
      const call = activeCalls.get(callId);
      if (!call) return;
      activeCalls.delete(callId);
      emitToUser(call.callerId, 'call:rejected', {
        callId,
        conversationId: conversationId || call.conversationId
      });
      await recordCallLogMessage({
        conversationId: call.conversationId,
        initiatedBy: call.callerId,
        status: 'declined',
        durationSec: 0
      });
    });

    socket.on('call:webrtc-offer', ({ callId, targetUserId, sdp } = {}) => {
      if (!callId || !targetUserId || !sdp) return;
      emitToUser(targetUserId, 'call:webrtc-offer', {
        callId,
        fromUserId: uid,
        sdp
      });
    });

    socket.on('call:webrtc-answer', ({ callId, targetUserId, sdp } = {}) => {
      if (!callId || !targetUserId || !sdp) return;
      emitToUser(targetUserId, 'call:webrtc-answer', {
        callId,
        fromUserId: uid,
        sdp
      });
    });

    socket.on('call:ice-candidate', ({ callId, targetUserId, candidate } = {}) => {
      if (!callId || !targetUserId || !candidate) return;
      emitToUser(targetUserId, 'call:ice-candidate', {
        callId,
        fromUserId: uid,
        candidate
      });
    });

    socket.on('call:hangup', async ({ callId, conversationId, durationSec } = {}) => {
      const call = activeCalls.get(callId);
      if (!call) return;
      activeCalls.delete(callId);

      const otherUserId = call.callerId === uid ? call.calleeId : call.callerId;
      emitToUser(otherUserId, 'call:ended', {
        callId,
        conversationId: conversationId || call.conversationId,
        endedBy: uid
      });

      if (call.status === 'connected') {
        const computed =
          Number(durationSec) > 0
            ? Number(durationSec)
            : call.connectedAt
              ? Math.max(1, Math.round((Date.now() - call.connectedAt.getTime()) / 1000))
              : 1;
        await recordCallLogMessage({
          conversationId: call.conversationId,
          initiatedBy: call.callerId,
          status: 'completed',
          durationSec: computed
        });
      } else {
        await recordCallLogMessage({
          conversationId: call.conversationId,
          initiatedBy: call.callerId,
          status: 'missed',
          durationSec: 0
        });
      }
    });

    socket.on('disconnect', async () => {
      // Clean up any active call if this user disconnected completely
      const socketSet = onlineSocketsByUser.get(uid);
      if (socketSet) {
        socketSet.delete(socket.id);
        if (socketSet.size === 0) {
          onlineSocketsByUser.delete(uid);
          const seen = new Date();
          User.findByIdAndUpdate(uid, { $set: { lastSeenAt: seen } }).catch(() => {});
          io.emit('presence:update', {
            userId: uid,
            isOnline: false,
            lastSeenAt: seen.toISOString()
          });

          for (const [cId, call] of activeCalls.entries()) {
            if (call.callerId === uid || call.calleeId === uid) {
              activeCalls.delete(cId);
              const peer = call.callerId === uid ? call.calleeId : call.callerId;
              emitToUser(peer, 'call:ended', {
                callId: cId,
                conversationId: call.conversationId,
                endedBy: uid
              });
              const wasConnected = call.status === 'connected';
              const dur =
                wasConnected && call.connectedAt
                  ? Math.max(1, Math.round((Date.now() - call.connectedAt.getTime()) / 1000))
                  : 0;
              recordCallLogMessage({
                conversationId: call.conversationId,
                initiatedBy: call.callerId,
                status: wasConnected ? 'completed' : 'missed',
                durationSec: dur
              }).catch(() => {});
            }
          }
        }
      }
    });
  });

  ioInstance = io;
  return io;
}

module.exports = {
  SAFE_PARTICIPANT_FIELDS,
  initSocketServer,
  getIo: () => ioInstance,
  isUserOnline,
  getOnlineUserIds,
  emitToUser,
  emitToUsers,
  createAndEmitNotification
};
