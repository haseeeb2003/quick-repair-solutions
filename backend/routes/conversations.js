const express = require('express');
const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { requireAuth } = require('../middleware/authMiddleware');
const {
  SAFE_PARTICIPANT_FIELDS,
  isUserOnline,
  emitToUsers,
  createAndEmitNotification
} = require('../realtime/socketHub');

const router = express.Router();

const BOOKING_SUMMARY_FIELDS =
  'bookingCode serviceTitle tradeCategory packageName estimatedRatePkr urgency scheduledDate timeSlot city area addressLine landmark clientLocation status etaMinutes expectedArrivalAt';

function serializeConversationForViewer(convDoc, viewerId) {
  const raw = convDoc.toObject ? convDoc.toObject() : { ...convDoc };
  const uid = String(viewerId);

  const participants = (raw.participants || []).map((p) => ({
    ...p,
    isOnline: isUserOnline(p._id)
  }));

  const counterpart =
    participants.find((p) => String(p._id) !== uid) || participants[0] || null;

  let myUnreadCount = 0;
  if (raw.unreadCounts instanceof Map) {
    myUnreadCount = raw.unreadCounts.get(uid) || 0;
  } else if (raw.unreadCounts && typeof raw.unreadCounts === 'object') {
    myUnreadCount = Number(raw.unreadCounts[uid]) || 0;
  }

  return {
    ...raw,
    participants,
    counterpart,
    myUnreadCount
  };
}

async function loadPopulatedConversation(convId) {
  return Conversation.findById(convId)
    .populate('participants', SAFE_PARTICIPANT_FIELDS)
    .populate('linkedBooking', BOOKING_SUMMARY_FIELDS)
    .lean();
}

// POST /api/conversations/start — Find or create protected 1-on-1 conversation
router.post('/start', requireAuth, async (req, res) => {
  try {
    const { participantId, bookingId, initialText } = req.body;
    let targetUserId = participantId;
    let bookingDoc = null;

    if (bookingId && mongoose.Types.ObjectId.isValid(bookingId)) {
      bookingDoc = await Booking.findById(bookingId);
      if (bookingDoc && !targetUserId) {
        const myId = String(req.user._id);
        targetUserId =
          String(bookingDoc.client) === myId
            ? String(bookingDoc.provider)
            : String(bookingDoc.client);
      }
    }

    if (!targetUserId || !mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ error: 'Valid participantId is required' });
    }

    if (String(targetUserId) === String(req.user._id)) {
      return res.status(400).json({ error: 'Cannot start a conversation with yourself' });
    }

    const otherUser = await User.findById(targetUserId).select('_id fullName').lean();
    if (!otherUser) {
      return res.status(404).json({ error: 'Counterpart account not found' });
    }

    let conv = await Conversation.findOne({
      participants: { $all: [req.user._id, otherUser._id], $size: 2 }
    });

    if (!conv) {
      // Auto-link latest active booking between these two users if bookingId wasn't explicitly passed
      if (!bookingDoc) {
        bookingDoc = await Booking.findOne({
          $or: [
            { client: req.user._id, provider: otherUser._id },
            { client: otherUser._id, provider: req.user._id }
          ],
          status: { $nin: ['cancelled', 'declined'] }
        }).sort({ createdAt: -1 });
      }

      conv = await Conversation.create({
        participants: [req.user._id, otherUser._id],
        linkedBooking: bookingDoc ? bookingDoc._id : null,
        lastMessageText: 'Protected QuickRepair conversation ready',
        lastMessageType: 'text',
        lastMessageAt: new Date(),
        unreadCounts: {
          [String(req.user._id)]: 0,
          [String(otherUser._id)]: 0
        },
        ...(bookingDoc &&
          bookingDoc.status === 'en_route' &&
          bookingDoc.etaMinutes > 0 && {
            activeEta: {
              minutes: bookingDoc.etaMinutes,
              expectedArrivalAt:
                bookingDoc.expectedArrivalAt ||
                new Date(Date.now() + bookingDoc.etaMinutes * 60 * 1000),
              statusText: `Arriving in ~${bookingDoc.etaMinutes} mins`,
              updatedAt: new Date(),
              updatedBy: bookingDoc.provider
            }
          })
      });
    } else if (bookingDoc && String(conv.linkedBooking) !== String(bookingDoc._id)) {
      conv.linkedBooking = bookingDoc._id;
      if (bookingDoc.status === 'en_route' && bookingDoc.etaMinutes > 0) {
        conv.activeEta = {
          minutes: bookingDoc.etaMinutes,
          expectedArrivalAt:
            bookingDoc.expectedArrivalAt ||
            new Date(Date.now() + bookingDoc.etaMinutes * 60 * 1000),
          statusText: `Arriving in ~${bookingDoc.etaMinutes} mins`,
          updatedAt: new Date(),
          updatedBy: bookingDoc.provider
        };
      }
      await conv.save();
    }

    if (initialText && String(initialText).trim()) {
      const clean = String(initialText).trim();
      const msg = await Message.create({
        conversation: conv._id,
        sender: req.user._id,
        messageType: 'text',
        text: clean,
        readBy: [req.user._id]
      });
      conv.lastMessageText = clean;
      conv.lastMessageType = 'text';
      conv.lastMessageAt = new Date();
      const prevUnread = conv.unreadCounts.get(String(otherUser._id)) || 0;
      conv.unreadCounts.set(String(otherUser._id), prevUnread + 1);
      await conv.save();

      const populatedMsg = await Message.findById(msg._id)
        .populate('sender', SAFE_PARTICIPANT_FIELDS)
        .lean();

      emitToUsers([req.user._id, otherUser._id], 'message:new', {
        conversationId: String(conv._id),
        message: populatedMsg
      });
    }

    const populatedConv = await loadPopulatedConversation(conv._id);
    return res.status(200).json({
      conversation: serializeConversationForViewer(populatedConv, req.user._id)
    });
  } catch (err) {
    console.error('POST /api/conversations/start error:', err);
    return res.status(400).json({ error: err.message || 'Could not open conversation' });
  }
});

// GET /api/conversations — User's inbox threads with unread counts & live online presence
router.get('/', requireAuth, async (req, res) => {
  try {
    const list = await Conversation.find({ participants: req.user._id })
      .populate('participants', SAFE_PARTICIPANT_FIELDS)
      .populate('linkedBooking', BOOKING_SUMMARY_FIELDS)
      .sort({ lastMessageAt: -1 })
      .limit(60)
      .lean();

    const serialized = list.map((c) => serializeConversationForViewer(c, req.user._id));
    const totalUnread = serialized.reduce((sum, c) => sum + (c.myUnreadCount || 0), 0);

    return res.json({
      count: serialized.length,
      totalUnread,
      conversations: serialized
    });
  } catch (err) {
    console.error('GET /api/conversations error:', err);
    return res.status(500).json({ error: 'Failed to load conversations' });
  }
});

// GET /api/conversations/:id/messages — Load message history & mark read
router.get('/:id/messages', requireAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    const conv = await Conversation.findById(req.params.id);
    if (!conv) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const uid = String(req.user._id);
    const participantIds = (conv.participants || []).map(String);
    if (!participantIds.includes(uid) && req.user.normalizedRole() !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to view this conversation' });
    }

    if ((conv.unreadCounts.get(uid) || 0) > 0) {
      conv.unreadCounts.set(uid, 0);
      await conv.save();
    }

    await Message.updateMany(
      { conversation: conv._id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );

    const messages = await Message.find({ conversation: conv._id })
      .populate('sender', SAFE_PARTICIPANT_FIELDS)
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();

    const populatedConv = await loadPopulatedConversation(conv._id);

    return res.json({
      conversation: serializeConversationForViewer(populatedConv, req.user._id),
      messages
    });
  } catch (err) {
    console.error('GET /api/conversations/:id/messages error:', err);
    return res.status(500).json({ error: 'Failed to load messages' });
  }
});

// POST /api/conversations/:id/messages — Send text, voice note, photo, or GPS location pin
router.post('/:id/messages', requireAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    const conv = await Conversation.findById(req.params.id);
    if (!conv) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const uid = String(req.user._id);
    const participantIds = (conv.participants || []).map(String);
    if (!participantIds.includes(uid)) {
      return res.status(403).json({ error: 'Not a participant in this conversation' });
    }

    const {
      messageType = 'text',
      text = '',
      mediaUrl = '',
      audioDurationSec = 0,
      locationPin = null
    } = req.body;

    if (!['text', 'voice', 'image', 'location'].includes(messageType)) {
      return res.status(400).json({ error: 'Unsupported messageType' });
    }
    if (messageType === 'text' && !String(text).trim()) {
      return res.status(400).json({ error: 'Message text cannot be empty' });
    }
    if ((messageType === 'voice' || messageType === 'image') && !mediaUrl) {
      return res.status(400).json({ error: 'mediaUrl is required for voice or image messages' });
    }
    if (
      messageType === 'location' &&
      (!locationPin ||
        typeof Number(locationPin.lat) !== 'number' ||
        Number.isNaN(Number(locationPin.lat)))
    ) {
      return res.status(400).json({ error: 'Valid lat/lng coordinates are required for location pins' });
    }

    const previewText =
      messageType === 'voice'
        ? 'Voice message'
        : messageType === 'image'
          ? text
            ? `Photo: ${String(text).trim()}`
            : 'Shared a photo'
          : messageType === 'location'
            ? `Shared location pin: ${locationPin.addressLabel || 'Service location'}`
            : String(text).trim();

    const created = await Message.create({
      conversation: conv._id,
      sender: req.user._id,
      messageType,
      text: String(text || '').trim(),
      mediaUrl: mediaUrl || '',
      audioDurationSec: Number(audioDurationSec) || 0,
      ...(messageType === 'location' && {
        locationPin: {
          lat: Number(locationPin.lat),
          lng: Number(locationPin.lng),
          addressLabel: String(locationPin.addressLabel || 'Pinned Service Location').trim(),
          landmark: String(locationPin.landmark || '').trim()
        }
      }),
      readBy: [req.user._id]
    });

    conv.lastMessageText = previewText;
    conv.lastMessageType = messageType;
    conv.lastMessageAt = new Date();

    const recipientIds = participantIds.filter((pid) => pid !== uid);
    for (const rid of recipientIds) {
      const curr = conv.unreadCounts.get(rid) || 0;
      conv.unreadCounts.set(rid, curr + 1);
    }
    await conv.save();

    const populatedMsg = await Message.findById(created._id)
      .populate('sender', SAFE_PARTICIPANT_FIELDS)
      .lean();

    const populatedConv = await loadPopulatedConversation(conv._id);

    emitToUsers(participantIds, 'message:new', {
      conversationId: String(conv._id),
      message: populatedMsg,
      lastMessageText: conv.lastMessageText,
      lastMessageType: conv.lastMessageType,
      lastMessageAt: conv.lastMessageAt
    });

    for (const rid of recipientIds) {
      await createAndEmitNotification({
        recipientId: rid,
        actorId: req.user._id,
        type: messageType === 'voice' ? 'voice_message' : 'new_message',
        title:
          messageType === 'voice'
            ? `New voice message from ${req.user.fullName}`
            : messageType === 'location'
              ? `${req.user.fullName} shared a location pin`
              : `New message from ${req.user.fullName}`,
        body: previewText.slice(0, 120),
        linkUrl: `/messages/${conv._id}`
      });
    }

    return res.status(201).json({
      message: populatedMsg,
      conversation: serializeConversationForViewer(populatedConv, req.user._id)
    });
  } catch (err) {
    console.error('POST /api/conversations/:id/messages error:', err);
    return res.status(400).json({ error: err.message || 'Could not send message' });
  }
});

// PATCH /api/conversations/:id/read — Reset unread counter
router.patch('/:id/read', requireAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    const conv = await Conversation.findById(req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found' });

    const uid = String(req.user._id);
    const participantIds = (conv.participants || []).map(String);
    if (!participantIds.includes(uid)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    conv.unreadCounts.set(uid, 0);
    await conv.save();

    await Message.updateMany(
      { conversation: conv._id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );

    emitToUsers(participantIds, 'messages:read', {
      conversationId: String(conv._id),
      readerId: uid
    });

    return res.json({ ok: true });
  } catch (_err) {
    return res.status(500).json({ error: 'Could not mark conversation read' });
  }
});

// POST /api/conversations/:id/eta — Live ETA update synced atomically with Booking
router.post('/:id/eta', requireAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    const conv = await Conversation.findById(req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found' });

    const uid = String(req.user._id);
    const participantIds = (conv.participants || []).map(String);
    if (!participantIds.includes(uid)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const parsedMins = Math.max(0, Number(req.body.minutes ?? 20));
    const arrivedNow = parsedMins === 0 || req.body.arrived === true;
    const expectedArrivalAt = arrivedNow
      ? new Date()
      : new Date(Date.now() + parsedMins * 60 * 1000);

    const statusLabel =
      req.body.statusLabel && String(req.body.statusLabel).trim()
        ? String(req.body.statusLabel).trim()
        : arrivedNow
          ? 'Service provider has arrived outside at your address'
          : `Service provider arriving in ~${parsedMins} mins`;

    conv.activeEta = {
      minutes: arrivedNow ? 0 : parsedMins,
      expectedArrivalAt,
      statusText: statusLabel,
      updatedAt: new Date(),
      updatedBy: req.user._id
    };
    conv.lastMessageText = statusLabel;
    conv.lastMessageType = 'eta_update';
    conv.lastMessageAt = new Date();

    const recipientIds = participantIds.filter((pid) => pid !== uid);
    for (const rid of recipientIds) {
      const curr = conv.unreadCounts.get(rid) || 0;
      conv.unreadCounts.set(rid, curr + 1);
    }

    // Atomically sync linked Booking (or find latest active booking between participants)
    let bookingDoc = null;
    if (conv.linkedBooking) {
      bookingDoc = await Booking.findById(conv.linkedBooking);
    }
    if (!bookingDoc && participantIds.length === 2) {
      bookingDoc = await Booking.findOne({
        $or: [
          { client: participantIds[0], provider: participantIds[1] },
          { client: participantIds[1], provider: participantIds[0] }
        ],
        status: { $in: ['accepted', 'en_route', 'in_progress'] }
      }).sort({ createdAt: -1 });
      if (bookingDoc) conv.linkedBooking = bookingDoc._id;
    }

    if (bookingDoc && !['completed', 'cancelled', 'declined'].includes(bookingDoc.status)) {
      bookingDoc.etaMinutes = arrivedNow ? 0 : parsedMins;
      bookingDoc.expectedArrivalAt = expectedArrivalAt;
      if (!arrivedNow && ['requested', 'accepted'].includes(bookingDoc.status)) {
        bookingDoc.status = 'en_route';
      }
      bookingDoc.timeline.push({
        status: bookingDoc.status,
        label: statusLabel,
        actorRole: String(bookingDoc.provider) === uid ? 'provider' : 'client'
      });
      await bookingDoc.save();
    }

    await conv.save();

    const msg = await Message.create({
      conversation: conv._id,
      sender: req.user._id,
      messageType: 'eta_update',
      text: statusLabel,
      etaUpdate: {
        minutes: arrivedNow ? 0 : parsedMins,
        expectedArrivalAt,
        statusLabel
      },
      readBy: [req.user._id]
    });

    const populatedMsg = await Message.findById(msg._id)
      .populate('sender', SAFE_PARTICIPANT_FIELDS)
      .lean();
    const populatedConv = await loadPopulatedConversation(conv._id);

    emitToUsers(participantIds, 'message:new', {
      conversationId: String(conv._id),
      message: populatedMsg,
      lastMessageText: conv.lastMessageText,
      lastMessageType: 'eta_update',
      lastMessageAt: conv.lastMessageAt
    });

    emitToUsers(participantIds, 'eta:updated', {
      conversationId: String(conv._id),
      activeEta: conv.activeEta,
      bookingId: bookingDoc ? String(bookingDoc._id) : null,
      bookingStatus: bookingDoc ? bookingDoc.status : null
    });

    for (const rid of recipientIds) {
      await createAndEmitNotification({
        recipientId: rid,
        actorId: req.user._id,
        type: 'eta_updated',
        title: `Live ETA update from ${req.user.fullName}`,
        body: statusLabel,
        linkUrl: `/messages/${conv._id}`
      });
    }

    return res.status(201).json({
      message: populatedMsg,
      activeEta: conv.activeEta,
      conversation: serializeConversationForViewer(populatedConv, req.user._id),
      linkedBooking: populatedConv.linkedBooking || null
    });
  } catch (err) {
    console.error('POST /api/conversations/:id/eta error:', err);
    return res.status(400).json({ error: err.message || 'Could not update ETA' });
  }
});

module.exports = router;
