import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { io as createClientSocket } from 'socket.io-client';

const root = process.cwd();
const require = createRequire(path.join(root, 'backend', 'server.js'));
require('dotenv').config({ path: path.join(root, 'backend', '.env') });

const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require(path.join(root, 'backend', 'models', 'User'));
const Booking = require(path.join(root, 'backend', 'models', 'Booking'));
const Conversation = require(path.join(root, 'backend', 'models', 'Conversation'));
const Message = require(path.join(root, 'backend', 'models', 'Message'));
const Notification = require(path.join(root, 'backend', 'models', 'Notification'));
const { httpServer } = require(path.join(root, 'backend', 'server'));

let passed = 0;
let failed = 0;

function assertCheck(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  [PASS] ${name}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function walkFiles(dir, exts = ['.js', '.jsx']) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkFiles(full, exts));
    else if (exts.includes(path.extname(entry.name))) results.push(full);
  }
  return results;
}

function waitForEvent(socket, eventName, predicate = () => true, timeoutMs = 4500) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(eventName, handler);
      reject(new Error(`Timed out waiting for socket event "${eventName}"`));
    }, timeoutMs);

    function handler(payload) {
      if (predicate(payload)) {
        clearTimeout(timer);
        socket.off(eventName, handler);
        resolve(payload);
      }
    }
    socket.on(eventName, handler);
  });
}

console.log('\n====================================================');
console.log('  QUICKREPAIR — PHASE 3 GREEN-GATE SELF-INSPECTION');
console.log('====================================================\n');

// ---------------------------------------------------------
// 1. STATIC GUARDRAILS SCAN (0 Ustad, 0 tel:, 0 <audio controls>)
// ---------------------------------------------------------
console.log('1. Auditing src/ for terminology, tel: links & raw <audio controls>...');
const srcFiles = walkFiles(path.join(root, 'src'));
let telCount = 0;
let rawAudioControlsCount = 0;
let ustadUiLeaks = [];

const ALLOWED_INTERNAL_TOKENS = [
  'UstadCard',
  'UstadProfilePage',
  'findUstads',
  'joinAsUstad',
  'ustad-card',
  'ustad-avatar',
  'ustad-online-ring',
  'ustad-name-link',
  'ustad-headline',
  'ustad-metrics-inline',
  'ustad-bio-excerpt',
  'ustad-card-foot',
  '/api/ustads',
  '/ustad',
  "'ustads'",
  '"ustads"'
];

for (const file of srcFiles) {
  const rel = path.relative(root, file);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (/tel:/i.test(line)) telCount++;
    if (/<audio[^>]*\bcontrols\b/i.test(line)) rawAudioControlsCount++;
    if (/استاد/.test(line)) ustadUiLeaks.push(`${rel}:${idx + 1}`);

    const cleaned = ALLOWED_INTERNAL_TOKENS.reduce((acc, tok) => acc.split(tok).join(''), line);
    const matches = [
      ...(cleaned.match(/'[^']*'/g) || []),
      ...(cleaned.match(/"[^"]*"/g) || []),
      ...(cleaned.match(/>[^<{]+</g) || [])
    ];
    for (const seg of matches) {
      if (/\bustad(s)?\b/i.test(seg)) ustadUiLeaks.push(`${rel}:${idx + 1}: ${seg}`);
    }
  });
}

assertCheck('0 occurrences of "Ustad" / "استاد" in UI strings', ustadUiLeaks.length === 0, ustadUiLeaks.join(', '));
assertCheck('0 occurrences of tel: links across src/', telCount === 0);
assertCheck('0 occurrences of raw <audio controls> across src/', rawAudioControlsCount === 0);

// ---------------------------------------------------------
// 2. START EPHEMERAL TEST SERVER & DUAL SOCKET.IO CLIENTS
// ---------------------------------------------------------
await mongoose.connect(process.env.MONGO_URI);
await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
const ephemeralPort = httpServer.address().port;
const baseUrl = `http://127.0.0.1:${ephemeralPort}`;

console.log(`\n2. Testing Dual Authenticated Socket.io + REST + WebRTC Signaling...`);

const ali = await User.findOne({ email: 'ali.client@qrs.pk' });
const ahmed = await User.findOne({ phoneNumber: '03001110004' });
const booking1041 = await Booking.findOne({ bookingCode: 'QR-1041' });

const aliToken = jwt.sign({ id: ali._id, role: 'client' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const ahmedToken = jwt.sign({ id: ahmed._id, role: 'laborer' }, process.env.JWT_SECRET, { expiresIn: '1h' });

async function authedJson(token, endpoint, options = {}) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json();
  return { status: res.status, data };
}

const createdMsgIds = [];
const createdNotifAnchor = new Date();
let uploadedAudioDiskPath = '';
let aliSocket = null;
let ahmedSocket = null;
let targetConvId = '';

try {
  // Connect both clients over Socket.io
  aliSocket = createClientSocket(baseUrl, {
    auth: { token: aliToken },
    transports: ['websocket']
  });
  await waitForEvent(aliSocket, 'connect');

  const presenceProm = waitForEvent(
    aliSocket,
    'presence:update',
    (p) => String(p.userId) === String(ahmed._id) && p.isOnline === true
  );

  ahmedSocket = createClientSocket(baseUrl, {
    auth: { token: ahmedToken },
    transports: ['websocket']
  });
  await waitForEvent(ahmedSocket, 'connect');
  const presenceEvt = await presenceProm;

  assertCheck(
    'Dual Socket.io JWT handshake & live presence:update broadcast',
    presenceEvt && presenceEvt.isOnline === true
  );

  // Start / open conversation & verify zero phoneNumber leak
  const startRes = await authedJson(aliToken, '/api/conversations/start', {
    method: 'POST',
    body: {
      participantId: String(ahmed._id),
      bookingId: booking1041 ? String(booking1041._id) : undefined
    }
  });
  const conv = startRes.data?.conversation;
  targetConvId = String(conv?._id || '');

  assertCheck(
    'POST /api/conversations/start returns thread with 0 phoneNumber/email leaks',
    startRes.status === 200 &&
      Boolean(targetConvId) &&
      conv.counterpart?.phoneNumber === undefined &&
      conv.counterpart?.email === undefined &&
      conv.participants.every((p) => p.phoneNumber === undefined && p.email === undefined)
  );

  // Real-time Text Message + Notification
  const ahmedTextProm = waitForEvent(
    ahmedSocket,
    'message:new',
    (p) => p.message?.text === 'Phase 3 automated text check'
  );
  const ahmedNotifProm = waitForEvent(
    ahmedSocket,
    'notification:new',
    (p) => p.notification?.type === 'new_message'
  );

  const textRes = await authedJson(aliToken, `/api/conversations/${targetConvId}/messages`, {
    method: 'POST',
    body: { messageType: 'text', text: 'Phase 3 automated text check' }
  });
  if (textRes.data?.message?._id) createdMsgIds.push(textRes.data.message._id);

  const [recvTextEvt, recvNotifEvt] = await Promise.all([ahmedTextProm, ahmedNotifProm]);
  assertCheck(
    'Real-time text message & notification:new delivered with sender phone stripped',
    textRes.status === 201 &&
      recvTextEvt.message.sender?.phoneNumber === undefined &&
      recvNotifEvt.notification.actor?.phoneNumber === undefined
  );

  // Audio Voice Note Upload + Delivery
  const form = new FormData();
  const dummyAudioBlob = new Blob([Buffer.from('RIFF$\x00\x00\x00WAVEfmt ')], {
    type: 'audio/wav'
  });
  form.append('file', dummyAudioBlob, 'verify-voice.wav');

  const uploadRes = await fetch(`${baseUrl}/api/uploads/audio`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ahmedToken}` },
    body: form
  });
  const uploadData = await uploadRes.json();
  if (uploadData.filename) {
    uploadedAudioDiskPath = path.join(root, 'backend', 'uploads', 'audio', uploadData.filename);
  }

  const aliVoiceProm = waitForEvent(
    aliSocket,
    'message:new',
    (p) => p.message?.messageType === 'voice'
  );
  const aliVoiceNotifProm = waitForEvent(
    aliSocket,
    'notification:new',
    (p) => p.notification?.type === 'voice_message'
  );

  const voiceMsgRes = await authedJson(ahmedToken, `/api/conversations/${targetConvId}/messages`, {
    method: 'POST',
    body: {
      messageType: 'voice',
      mediaUrl: uploadData.url,
      audioDurationSec: 7,
      text: 'Voice message'
    }
  });
  if (voiceMsgRes.data?.message?._id) createdMsgIds.push(voiceMsgRes.data.message._id);

  const [recvVoiceEvt, recvVoiceNotif] = await Promise.all([aliVoiceProm, aliVoiceNotifProm]);
  assertCheck(
    'Voice-note audio upload (/api/uploads/audio) & real-time voice_message delivery',
    uploadRes.status === 201 &&
      voiceMsgRes.status === 201 &&
      recvVoiceEvt.message.audioDurationSec === 7 &&
      recvVoiceNotif.notification.type === 'voice_message'
  );

  // GPS Location Pin Card Delivery
  const ahmedLocProm = waitForEvent(
    ahmedSocket,
    'message:new',
    (p) => p.message?.messageType === 'location'
  );
  const locRes = await authedJson(aliToken, `/api/conversations/${targetConvId}/messages`, {
    method: 'POST',
    body: {
      messageType: 'location',
      text: 'Test GPS Pin',
      locationPin: {
        lat: 24.9215,
        lng: 67.0934,
        addressLabel: 'House B-42, Gulshan-e-Iqbal',
        landmark: 'Opposite Corner Park'
      }
    }
  });
  if (locRes.data?.message?._id) createdMsgIds.push(locRes.data.message._id);
  const recvLocEvt = await ahmedLocProm;

  assertCheck(
    'GPS Location Pin card delivered with coordinates, addressLabel & landmark',
    locRes.status === 201 &&
      recvLocEvt.message.locationPin?.lat === 24.9215 &&
      recvLocEvt.message.locationPin?.landmark === 'Opposite Corner Park'
  );

  // Live ETA Update Syncing Atomically to Booking.expectedArrivalAt
  const aliEtaProm = waitForEvent(
    aliSocket,
    'eta:updated',
    (p) => p.activeEta?.minutes === 35
  );
  const etaRes = await authedJson(ahmedToken, `/api/conversations/${targetConvId}/eta`, {
    method: 'POST',
    body: {
      minutes: 35,
      statusLabel: 'Service provider arriving in ~35 mins'
    }
  });
  if (etaRes.data?.message?._id) createdMsgIds.push(etaRes.data.message._id);
  const recvEtaEvt = await aliEtaProm;

  const syncedBooking = booking1041 ? await Booking.findById(booking1041._id).lean() : null;
  assertCheck(
    'POST /api/conversations/:id/eta broadcasts eta:updated & syncs Booking.etaMinutes + expectedArrivalAt',
    etaRes.status === 201 &&
      recvEtaEvt.activeEta.minutes === 35 &&
      (!syncedBooking || (syncedBooking.etaMinutes === 35 && Boolean(syncedBooking.expectedArrivalAt)))
  );

  // WebRTC Voice Call Signaling Round-Trip + call_log Persistence
  const testCallId = `verify_call_${Date.now()}`;
  const incomingProm = waitForEvent(ahmedSocket, 'call:incoming', (p) => p.callId === testCallId);
  aliSocket.emit('call:ring', {
    callId: testCallId,
    conversationId: targetConvId,
    targetUserId: String(ahmed._id)
  });
  const incomingEvt = await incomingProm;

  assertCheck(
    'WebRTC call:ring -> call:incoming delivered with caller phoneNumber stripped',
    incomingEvt.caller?.fullName === ali.fullName && incomingEvt.caller?.phoneNumber === undefined
  );

  const acceptedProm = waitForEvent(aliSocket, 'call:accepted', (p) => p.callId === testCallId);
  ahmedSocket.emit('call:accept', { callId: testCallId, conversationId: targetConvId });
  await acceptedProm;

  const offerProm = waitForEvent(ahmedSocket, 'call:webrtc-offer', (p) => p.callId === testCallId);
  aliSocket.emit('call:webrtc-offer', {
    callId: testCallId,
    targetUserId: String(ahmed._id),
    sdp: { type: 'offer', sdp: 'v=0\r\no=- 1 1 IN IP4 127.0.0.1\r\n' }
  });
  await offerProm;

  const answerProm = waitForEvent(aliSocket, 'call:webrtc-answer', (p) => p.callId === testCallId);
  ahmedSocket.emit('call:webrtc-answer', {
    callId: testCallId,
    targetUserId: String(ali._id),
    sdp: { type: 'answer', sdp: 'v=0\r\no=- 2 2 IN IP4 127.0.0.1\r\n' }
  });
  await answerProm;

  const iceProm = waitForEvent(ahmedSocket, 'call:ice-candidate', (p) => p.callId === testCallId);
  aliSocket.emit('call:ice-candidate', {
    callId: testCallId,
    targetUserId: String(ahmed._id),
    candidate: { candidate: 'candidate:1 1 UDP 2122252543 127.0.0.1 50000 typ host' }
  });
  await iceProm;

  const callLogMsgProm = waitForEvent(
    ahmedSocket,
    'message:new',
    (p) => p.message?.messageType === 'call_log' && p.message?.callLog?.durationSec === 48
  );
  const endedProm = waitForEvent(ahmedSocket, 'call:ended', (p) => p.callId === testCallId);

  aliSocket.emit('call:hangup', {
    callId: testCallId,
    conversationId: targetConvId,
    durationSec: 48
  });

  const [callLogEvt] = await Promise.all([callLogMsgProm, endedProm]);
  if (callLogEvt.message?._id) createdMsgIds.push(callLogEvt.message._id);

  assertCheck(
    'WebRTC offer/answer/ICE round-trip & call:hangup persists completed call_log message',
    callLogEvt.message.callLog.status === 'completed' &&
      callLogEvt.message.text === 'Platform Voice Call · 48s'
  );

  // Verify GET /api/conversations/:id/messages strips phoneNumber across all messages
  const historyRes = await authedJson(aliToken, `/api/conversations/${targetConvId}/messages`);
  const allMsgsSafe = (historyRes.data?.messages || []).every(
    (m) => m.sender?.phoneNumber === undefined && m.sender?.email === undefined
  );
  assertCheck(
    'GET /api/conversations/:id/messages strips phoneNumber & email from every message sender',
    historyRes.status === 200 && allMsgsSafe
  );
} finally {
  if (aliSocket) aliSocket.disconnect();
  if (ahmedSocket) ahmedSocket.disconnect();

  // Clean up test artifacts & restore clean seeded state
  if (createdMsgIds.length > 0) {
    await Message.deleteMany({ _id: { $in: createdMsgIds } });
  }
  await Notification.deleteMany({ createdAt: { $gte: createdNotifAnchor } });
  if (uploadedAudioDiskPath && fs.existsSync(uploadedAudioDiskPath)) {
    fs.unlinkSync(uploadedAudioDiskPath);
  }

  const restoreEta = new Date(Date.now() + 20 * 60 * 1000);
  if (targetConvId) {
    await Conversation.findByIdAndUpdate(targetConvId, {
      $set: {
        lastMessageText: 'Service provider arriving in ~20 mins',
        lastMessageType: 'eta_update',
        activeEta: {
          minutes: 20,
          expectedArrivalAt: restoreEta,
          statusText: 'Service provider arriving in ~20 mins',
          updatedAt: new Date(),
          updatedBy: ahmed._id
        },
        [`unreadCounts.${ali._id}`]: 1,
        [`unreadCounts.${ahmed._id}`]: 0
      }
    });
  }
  if (booking1041) {
    await Booking.findByIdAndUpdate(booking1041._id, {
      $set: {
        status: 'en_route',
        etaMinutes: 20,
        expectedArrivalAt: restoreEta
      }
    });
  }

  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
}

console.log('\n----------------------------------------------------');
console.log(`  PHASE 3 VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('----------------------------------------------------\n');

if (failed > 0) {
  process.exit(1);
}
