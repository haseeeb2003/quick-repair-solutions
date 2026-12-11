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
const Service = require(path.join(root, 'backend', 'models', 'Service'));
const Booking = require(path.join(root, 'backend', 'models', 'Booking'));
const Conversation = require(path.join(root, 'backend', 'models', 'Conversation'));
const Message = require(path.join(root, 'backend', 'models', 'Message'));
const Notification = require(path.join(root, 'backend', 'models', 'Notification'));
const Review = require(path.join(root, 'backend', 'models', 'Review'));
const Report = require(path.join(root, 'backend', 'models', 'Report'));
const { recalculateProviderCredibility } = require(path.join(root, 'backend', 'utils', 'credibilityEngine'));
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

function waitForEvent(socket, eventName, predicate = () => true, timeoutMs = 5000) {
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

console.log('\n================================================================');
console.log('  QUICKREPAIR — MASTER ALL-PHASES (1–4) GREEN-GATE INSPECTION');
console.log('================================================================\n');

// -------------------------------------------------------------------
// SECTION 1: STATIC GUARDRAILS, ASSETS & CLOUD LAUNCH KIT AUDIT
// -------------------------------------------------------------------
console.log('1. Auditing UI terminology, privacy guardrails, WebP assets & Cloud Launch Kit...');

const srcFiles = walkFiles(path.join(root, 'src'));
const htmlFiles = [path.join(root, 'index.html')];
let telLeaks = [];
let rawAudioLeaks = [];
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

for (const file of [...srcFiles, ...htmlFiles]) {
  if (!fs.existsSync(file)) continue;
  const rel = path.relative(root, file);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (/tel:/i.test(line)) telLeaks.push(`${rel}:${idx + 1}`);
    if (/<audio[^>]*\bcontrols\b/i.test(line)) rawAudioLeaks.push(`${rel}:${idx + 1}`);
    if (/استاد/.test(line)) ustadUiLeaks.push(`${rel}:${idx + 1}`);

    const cleaned = ALLOWED_INTERNAL_TOKENS.reduce((acc, tok) => acc.split(tok).join(''), line);
    const segments = [
      ...(cleaned.match(/'[^']*'/g) || []),
      ...(cleaned.match(/"[^"]*"/g) || []),
      ...(cleaned.match(/>[^<{]+</g) || [])
    ];
    for (const seg of segments) {
      if (/\bustad(s)?\b/i.test(seg)) {
        ustadUiLeaks.push(`${rel}:${idx + 1}: ${seg.trim()}`);
      }
    }
  });
}

assertCheck('0 occurrences of "Ustad" / "استاد" in UI strings & index.html', ustadUiLeaks.length === 0, ustadUiLeaks.slice(0, 5).join(' | '));
assertCheck('0 occurrences of tel: direct cellular links across codebase', telLeaks.length === 0, telLeaks.join(', '));
assertCheck('0 raw <audio controls> browser bars across codebase', rawAudioLeaks.length === 0, rawAudioLeaks.join(', '));

const avatarsDir = path.join(root, 'public', 'assets', 'avatars');
const avatarFiles = fs.existsSync(avatarsDir) ? fs.readdirSync(avatarsDir) : [];
const legacySvgCartoons = avatarFiles.filter((f) => /^ustad-.*\.svg$/i.test(f));
const webpPortraits = avatarFiles.filter((f) => f.endsWith('.webp'));

const tradesDir = path.join(root, 'public', 'assets', 'trades');
const heroDir = path.join(root, 'public', 'assets', 'hero');
const tradeWebps = fs.existsSync(tradesDir) ? fs.readdirSync(tradesDir).filter((f) => f.endsWith('.webp')) : [];
const heroWebps = fs.existsSync(heroDir) ? fs.readdirSync(heroDir).filter((f) => f.endsWith('.webp')) : [];
const oversizedWebps = [
  ...webpPortraits.map((f) => path.join(avatarsDir, f)),
  ...tradeWebps.map((f) => path.join(tradesDir, f)),
  ...heroWebps.map((f) => path.join(heroDir, f))
].filter((fullPath) => fs.statSync(fullPath).size > 90 * 1024);

assertCheck('0 legacy cartoon ustad-*.svg files remaining in public/assets/avatars/', legacySvgCartoons.length === 0, legacySvgCartoons.join(', '));
assertCheck(
  'All 8 portrait WebPs, 9 trade WebPs & 1 hero WebP present and under 90 KB each',
  webpPortraits.length === 8 && tradeWebps.length === 9 && heroWebps.length === 1 && oversizedWebps.length === 0
);

const requiredDeployFiles = [
  'public/_redirects',
  'vercel.json',
  'render.yaml',
  '.env.example',
  'backend/.env.example',
  'README.md'
];
const missingDeployFiles = requiredDeployFiles.filter((relPath) => !fs.existsSync(path.join(root, relPath)));
assertCheck('All $0 Cloud Launch Kit files (_redirects, vercel.json, render.yaml, .env.examples, README.md) exist', missingDeployFiles.length === 0, missingDeployFiles.join(', '));

// -------------------------------------------------------------------
// SECTION 2: EPHEMERAL FULL-STACK SERVER & MONGODB DATA AUDIT
// -------------------------------------------------------------------
await mongoose.connect(process.env.MONGO_URI);
await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
const ephemeralPort = httpServer.address().port;
const baseUrl = `http://127.0.0.1:${ephemeralPort}`;

async function apiJson(endpoint, { method = 'GET', token = null, body = undefined } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
}

console.log('\n2. Auditing MongoDB documents, Security Headers, Zero-Commission Health & Phase 1 Discovery...');

const [allUsers, allServices, allReviews] = await Promise.all([
  User.find({}).lean(),
  Service.find({}).lean(),
  Review.find({}).lean()
]);

const dbUstadLeaks = [];
for (const u of allUsers) {
  if ([u.fullName, u.profession, u.bio, u.bioUr, u.credibility?.tier].some((v) => v && (/\bustad(s)?\b/i.test(v) || /استاد/.test(v)))) {
    dbUstadLeaks.push(`User:${u.fullName}`);
  }
}
for (const s of allServices) {
  const faqs = (s.faqs || []).map((f) => `${f.question} ${f.answer}`).join(' ');
  if ([s.title, s.titleUr, s.description, s.descriptionUr, faqs].some((v) => v && (/\bustad(s)?\b/i.test(v) || /استاد/.test(v)))) {
    dbUstadLeaks.push(`Service:${s.title}`);
  }
}
for (const r of allReviews) {
  if ([r.comment, r.providerReply?.text].some((v) => v && (/\bustad(s)?\b/i.test(v) || /استاد/.test(v)))) {
    dbUstadLeaks.push(`Review:${r._id}`);
  }
}
assertCheck('0 occurrences of "Ustad" / "استاد" in MongoDB User, Service & Review collections', dbUstadLeaks.length === 0, dbUstadLeaks.slice(0, 5).join(', '));

const healthRes = await apiJson('/api/health');
assertCheck(
  'GET /api/health confirms Helmet headers, Socket.io & Rs. 0 Direct On-Site Settlement mode',
  healthRes.status === 200 &&
    healthRes.data?.paymentHandling === 'disabled_direct_settlement' &&
    healthRes.data?.commissionEnabled === false &&
    Boolean(healthRes.headers.get('x-content-type-options'))
);

const locMetaRes = await apiJson('/api/meta/catalog');
assertCheck(
  'GET /api/meta/catalog serves 9 physical hard-labor trades & 4 major cities',
  locMetaRes.status === 200 &&
    (locMetaRes.data?.trades || []).length === 9 &&
    Object.keys(locMetaRes.data?.locations || {}).length >= 4
);

const provRes = await apiJson('/api/providers?lat=24.9207&lng=67.0924&radiusKm=all&limit=12');
const provList = provRes.data?.providers || [];
assertCheck(
  'GET /api/providers $geoNear proximity ranking works & strips phoneNumber/email',
  provRes.status === 200 &&
    provList.length >= 8 &&
    typeof provList[0].distanceKm === 'number' &&
    provList.every((p) => p.phoneNumber === undefined && p.email === undefined)
);

const sampleProvId = String(provList[0]._id);
const provDetailRes = await apiJson(`/api/providers/${sampleProvId}?lat=24.9207&lng=67.0924`);
const srvListRes = await apiJson('/api/services?lat=24.9207&lng=67.0924&radiusKm=all&limit=12');
assertCheck(
  'GET /api/providers/:id and GET /api/services strip phoneNumber & email completely',
  provDetailRes.status === 200 &&
    provDetailRes.data?.provider?.phoneNumber === undefined &&
    provDetailRes.data?.provider?.email === undefined &&
    srvListRes.status === 200 &&
    (srvListRes.data?.services || []).every((s) => s.laborer?.phoneNumber === undefined && s.laborer?.email === undefined)
);

// -------------------------------------------------------------------
// SECTION 3: PHASE 2 BOOKING FSM + PHASE 4 4-PILLAR VERIFIED REVIEW
// -------------------------------------------------------------------
console.log('\n3. Testing Phase 2 Booking FSM + Phase 4 Verified Review & Credibility Engine...');

const ali = await User.findOne({ email: 'ali.client@qrs.pk' });
const ahmed = await User.findOne({ phoneNumber: '03001110004' });
const adminUser = await User.findOne({ email: 'admin@qrs.pk' });
const kamran = await User.findOne({ phoneNumber: '03001110006' }) || ahmed;
const ahmedService = await Service.findOne({ laborer: ahmed._id });

const aliToken = jwt.sign({ id: ali._id, role: 'client' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const ahmedToken = jwt.sign({ id: ahmed._id, role: 'laborer' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const kamranToken = jwt.sign({ id: kamran._id, role: 'laborer' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const adminToken = jwt.sign({ id: adminUser._id, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1h' });

const testDate = '2029-05-15';
const testSlot = 'Morning (9 AM – 12 PM)';
await Booking.deleteMany({ scheduledDate: testDate });

let tempBookingId = null;
let tempReviewId = null;
let tempReportId = null;
const createdMsgIds = [];
const notifCleanupStart = new Date();
let uploadedAudioDiskPath = '';
let aliSocket = null;
let ahmedSocket = null;
let targetConvId = '';
const kamranSnapshot = await User.findById(kamran._id).lean();
const booking1041 = await Booking.findOne({ bookingCode: 'QR-1041' }).lean();

try {
  // Check seeded bookings privacy
  const aliBookingsRes = await apiJson('/api/bookings', { token: aliToken });
  assertCheck(
    'GET /api/bookings returns bookings with 0 phoneNumber/email leaks & unreviewed #QR-1036 ready',
    aliBookingsRes.status === 200 &&
      (aliBookingsRes.data?.bookings || []).some((b) => b.bookingCode === 'QR-1036' && b.status === 'completed' && !b.isReviewed) &&
      (aliBookingsRes.data?.bookings || []).every(
        (b) =>
          b.client?.phoneNumber === undefined &&
          b.client?.email === undefined &&
          b.provider?.phoneNumber === undefined &&
          b.provider?.email === undefined
      )
  );

  // Create Booking
  const createBookRes = await apiJson('/api/bookings', {
    method: 'POST',
    token: aliToken,
    body: {
      providerId: String(ahmed._id),
      serviceId: ahmedService ? String(ahmedService._id) : undefined,
      packageName: 'Visit & Fault Diagnosis',
      estimatedRatePkr: 600,
      urgency: 'scheduled',
      scheduledDate: testDate,
      timeSlot: testSlot,
      city: 'Karachi',
      area: 'Gulshan-e-Iqbal',
      addressLine: 'House B-88, Block 13-D',
      landmark: 'Near Central Mosque',
      coordinates: [67.0924, 24.9207],
      problemNote: 'Master Green-Gate booking test'
    }
  });
  tempBookingId = createBookRes.data?.booking?._id;
  assertCheck(
    'POST /api/bookings creates requested booking cleanly',
    createBookRes.status === 201 && createBookRes.data?.booking?.status === 'requested'
  );

  // Premature review attempt before completion must fail (400)
  const prematureReviewRes = await apiJson('/api/reviews', {
    method: 'POST',
    token: aliToken,
    body: {
      bookingId: String(tempBookingId),
      subRatings: { skillQuality: 5, punctuality: 5, behavior: 5, fairPricing: 5 },
      comment: 'Should fail before completion'
    }
  });
  assertCheck('POST /api/reviews blocks review before booking is completed (HTTP 400)', prematureReviewRes.status === 400);

  // Accept -> Busy slot -> 409 double booking conflict -> en_route -> start_work -> work_done -> complete
  const acceptRes = await apiJson(`/api/bookings/${tempBookingId}/status`, {
    method: 'PATCH',
    token: ahmedToken,
    body: { action: 'accept' }
  });
  const busyRes = await apiJson(`/api/bookings/busy-slots/${ahmed._id}?date=${testDate}`);
  const conflictRes = await apiJson('/api/bookings', {
    method: 'POST',
    token: aliToken,
    body: {
      providerId: String(ahmed._id),
      packageName: 'Visit & Fault Diagnosis',
      estimatedRatePkr: 600,
      urgency: 'scheduled',
      scheduledDate: testDate,
      timeSlot: testSlot,
      city: 'Karachi',
      area: 'Gulshan-e-Iqbal',
      addressLine: 'Duplicate Slot Test'
    }
  });
  assertCheck(
    'Accepted slot appears in busy-slots & rejects double-booking with HTTP 409',
    acceptRes.status === 200 &&
      (busyRes.data?.busySlots || []).includes(testSlot) &&
      conflictRes.status === 409
  );

  await apiJson(`/api/bookings/${tempBookingId}/status`, {
    method: 'PATCH',
    token: ahmedToken,
    body: { action: 'en_route', etaMinutes: 25 }
  });
  await apiJson(`/api/bookings/${tempBookingId}/status`, {
    method: 'PATCH',
    token: ahmedToken,
    body: { action: 'start_work' }
  });
  await apiJson(`/api/bookings/${tempBookingId}/status`, {
    method: 'PATCH',
    token: ahmedToken,
    body: { action: 'work_done' }
  });
  const completeRes = await apiJson(`/api/bookings/${tempBookingId}/status`, {
    method: 'PATCH',
    token: aliToken,
    body: { action: 'complete' }
  });
  assertCheck(
    'Full Booking FSM (requested -> accepted -> en_route -> in_progress -> work_done -> completed) succeeds',
    completeRes.status === 200 && completeRes.data?.booking?.status === 'completed'
  );

  // Submit 4-Pillar Verified Review
  const submitRevRes = await apiJson('/api/reviews', {
    method: 'POST',
    token: aliToken,
    body: {
      bookingId: String(tempBookingId),
      subRatings: {
        skillQuality: 5,
        punctuality: 5,
        behavior: 5,
        fairPricing: 4
      },
      endorsementTags: ['Master Diagnostic', 'On-Time Arrival'],
      comment: 'Clean DB wiring diagnostic and fast circuit breaker fix.'
    }
  });
  tempReviewId = submitRevRes.data?.review?._id;
  const updatedBookingAfterRev = await Booking.findById(tempBookingId).lean();

  assertCheck(
    'POST /api/reviews records 4-pillar review, sets booking.isReviewed=true & recalculates credibility',
    submitRevRes.status === 201 &&
      Boolean(tempReviewId) &&
      updatedBookingAfterRev?.isReviewed === true &&
      submitRevRes.data?.updatedCredibility?.score >= 75 &&
      Boolean(submitRevRes.data?.updatedCredibility?.subRatings?.skillQuality)
  );

  // Duplicate review guard (409)
  const dupRevRes = await apiJson('/api/reviews', {
    method: 'POST',
    token: aliToken,
    body: {
      bookingId: String(tempBookingId),
      subRatings: { skillQuality: 5, punctuality: 5, behavior: 5, fairPricing: 5 },
      comment: 'Duplicate attempt'
    }
  });
  assertCheck('POST /api/reviews blocks duplicate review on same booking (HTTP 409)', dupRevRes.status === 409);

  // Provider Reply
  const replyRes = await apiJson(`/api/reviews/${tempReviewId}/reply`, {
    method: 'POST',
    token: ahmedToken,
    body: { text: 'Thank you for trusting my electrical service!' }
  });
  assertCheck(
    'POST /api/reviews/:id/reply saves public provider reply',
    replyRes.status === 200 &&
      replyRes.data?.review?.providerReply?.text === 'Thank you for trusting my electrical service!'
  );

  // Public Reviews Histogram & Zero Phone Leak
  const pubRevRes = await apiJson(`/api/reviews/provider/${ahmed._id}`);
  assertCheck(
    'GET /api/reviews/provider/:id returns 5★..1★ histogram, 4-pillar subRatings & 0 phone/email leaks',
    pubRevRes.status === 200 &&
      pubRevRes.data?.summary?.totalVerifiedReviews >= 4 &&
      Boolean(pubRevRes.data?.summary?.histogram?.['5'] >= 1) &&
      (pubRevRes.data?.reviews || []).every(
        (r) => r.reviewer?.phoneNumber === undefined && r.reviewer?.email === undefined
      )
  );

  // -------------------------------------------------------------------
  // SECTION 4: PHASE 3 REAL-TIME SOCKET.IO + VOICE + GPS + ETA + WEBRTC
  // -------------------------------------------------------------------
  console.log('\n4. Testing Phase 3 Real-Time Socket.io, Voice Upload, GPS Pin, Live ETA & WebRTC...');

  aliSocket = createClientSocket(baseUrl, { auth: { token: aliToken }, transports: ['websocket'] });
  await waitForEvent(aliSocket, 'connect');

  const presenceProm = waitForEvent(
    aliSocket,
    'presence:update',
    (p) => String(p.userId) === String(ahmed._id) && p.isOnline === true
  );
  ahmedSocket = createClientSocket(baseUrl, { auth: { token: ahmedToken }, transports: ['websocket'] });
  await waitForEvent(ahmedSocket, 'connect');
  await presenceProm;

  const convStartRes = await apiJson('/api/conversations/start', {
    method: 'POST',
    token: aliToken,
    body: {
      participantId: String(ahmed._id),
      bookingId: booking1041 ? String(booking1041._id) : undefined
    }
  });
  targetConvId = String(convStartRes.data?.conversation?._id || '');
  assertCheck(
    'Socket.io presence + POST /api/conversations/start with 0 phoneNumber/email leaks',
    convStartRes.status === 200 &&
      Boolean(targetConvId) &&
      convStartRes.data.conversation.counterpart?.phoneNumber === undefined &&
      convStartRes.data.conversation.counterpart?.email === undefined
  );

  // Real-time text + voice upload + location pin + live ETA
  const ahmedMsgProm = waitForEvent(
    ahmedSocket,
    'message:new',
    (p) => p.message?.text === 'Master verification text ping'
  );
  const textMsgRes = await apiJson(`/api/conversations/${targetConvId}/messages`, {
    method: 'POST',
    token: aliToken,
    body: { messageType: 'text', text: 'Master verification text ping' }
  });
  if (textMsgRes.data?.message?._id) createdMsgIds.push(textMsgRes.data.message._id);
  const recvMsgEvt = await ahmedMsgProm;

  const audioForm = new FormData();
  audioForm.append(
    'file',
    new Blob([Buffer.from('RIFF$\x00\x00\x00WAVEfmt ')], { type: 'audio/wav' }),
    'master-verify.wav'
  );
  const upAudioRes = await fetch(`${baseUrl}/api/uploads/audio`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ahmedToken}` },
    body: audioForm
  });
  const upAudioData = await upAudioRes.json();
  if (upAudioData.filename) {
    uploadedAudioDiskPath = path.join(root, 'backend', 'uploads', 'audio', upAudioData.filename);
  }

  const voiceMsgRes = await apiJson(`/api/conversations/${targetConvId}/messages`, {
    method: 'POST',
    token: ahmedToken,
    body: { messageType: 'voice', mediaUrl: upAudioData.url, audioDurationSec: 6, text: 'Voice note' }
  });
  if (voiceMsgRes.data?.message?._id) createdMsgIds.push(voiceMsgRes.data.message._id);

  const locMsgRes = await apiJson(`/api/conversations/${targetConvId}/messages`, {
    method: 'POST',
    token: aliToken,
    body: {
      messageType: 'location',
      text: 'GPS Pin',
      locationPin: { lat: 24.9209, lng: 67.0928, addressLabel: 'Gulshan Block 13-D', landmark: 'Main Park' }
    }
  });
  if (locMsgRes.data?.message?._id) createdMsgIds.push(locMsgRes.data.message._id);

  const etaEvtProm = waitForEvent(aliSocket, 'eta:updated', (p) => p.activeEta?.minutes === 28);
  const etaRes = await apiJson(`/api/conversations/${targetConvId}/eta`, {
    method: 'POST',
    token: ahmedToken,
    body: { minutes: 28, statusLabel: 'Service provider arriving in ~28 mins' }
  });
  if (etaRes.data?.message?._id) createdMsgIds.push(etaRes.data.message._id);
  await etaEvtProm;
  const synced1041 = booking1041 ? await Booking.findById(booking1041._id).lean() : null;

  assertCheck(
    'Real-time text, /api/uploads/audio voice note, GPS location pin & atomic Booking ETA sync work',
    recvMsgEvt.message?.sender?.phoneNumber === undefined &&
      upAudioRes.status === 201 &&
      voiceMsgRes.status === 201 &&
      locMsgRes.status === 201 &&
      etaRes.status === 201 &&
      (!synced1041 || synced1041.etaMinutes === 28)
  );

  // WebRTC Signaling + call_log
  const callId = `master_call_${Date.now()}`;
  const incomingProm = waitForEvent(ahmedSocket, 'call:incoming', (p) => p.callId === callId);
  aliSocket.emit('call:ring', { callId, conversationId: targetConvId, targetUserId: String(ahmed._id) });
  const incomingCall = await incomingProm;

  const acceptedProm = waitForEvent(aliSocket, 'call:accepted', (p) => p.callId === callId);
  ahmedSocket.emit('call:accept', { callId, conversationId: targetConvId });
  await acceptedProm;

  const callLogProm = waitForEvent(
    ahmedSocket,
    'message:new',
    (p) => p.message?.messageType === 'call_log' && p.message?.callLog?.durationSec === 32
  );
  aliSocket.emit('call:hangup', { callId, conversationId: targetConvId, durationSec: 32 });
  const callLogEvt = await callLogProm;
  if (callLogEvt.message?._id) createdMsgIds.push(callLogEvt.message._id);

  assertCheck(
    'WebRTC call signaling & completed call_log persistence work with 0 phone leaks',
    incomingCall.caller?.phoneNumber === undefined &&
      callLogEvt.message?.callLog?.status === 'completed'
  );

  // -------------------------------------------------------------------
  // SECTION 5: PHASE 4 LEADERBOARD, COACH, VERIFICATION, REPORTS & ADMIN
  // -------------------------------------------------------------------
  console.log('\n5. Testing Phase 4 Leaderboard, Growth Coach, Verification Queue, Reports & Admin Center...');

  const lbRes = await apiJson('/api/leaderboard?city=Karachi&category=electrical');
  const leaders = lbRes.data?.leaders || [];
  let monotonic = true;
  for (let i = 1; i < leaders.length; i++) {
    if (leaders[i].rankPoints > leaders[i - 1].rankPoints) monotonic = false;
  }
  assertCheck(
    'GET /api/leaderboard ranks providers monotonically by merit & strips phoneNumber/email',
    lbRes.status === 200 &&
      leaders.length >= 1 &&
      monotonic &&
      leaders.every((l) => l.phoneNumber === undefined && l.email === undefined)
  );

  const coachRes = await apiJson('/api/verification/coach', { token: ahmedToken });
  assertCheck(
    'GET /api/verification/coach returns bilingual EN/UR audio growth insights',
    coachRes.status === 200 &&
      Boolean(coachRes.data?.coach?.speechSummaryEn) &&
      Boolean(coachRes.data?.coach?.speechSummaryUr) &&
      Array.isArray(coachRes.data?.coach?.actionStepsEn) &&
      coachRes.data.coach.actionStepsEn.length >= 1
  );

  // Non-admin blocked from /api/admin/overview
  const forbiddenAdminRes = await apiJson('/api/admin/overview', { token: aliToken });
  assertCheck('Non-admin access to /api/admin/* is strictly rejected with HTTP 403', forbiddenAdminRes.status === 403);

  // Verification submit + Admin 1-click approve (using temporary modification on Kamran, restored in finally)
  await User.findByIdAndUpdate(kamran._id, {
    $set: { 'verification.isIdentityVerified': false, 'verification.status': 'unsubmitted' }
  });
  const verSubmitRes = await apiJson('/api/verification/submit', {
    method: 'POST',
    token: kamranToken,
    body: {
      documentUrls: ['/assets/trades/trade-plumbing.webp'],
      note: 'CNIC & Plumbing Trade Certificate'
    }
  });
  const adminApproveRes = await apiJson(`/api/admin/verifications/${kamran._id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { action: 'approve', badgeLabel: 'CNIC & Trade Verified' }
  });
  assertCheck(
    'POST /api/verification/submit + Admin PATCH /api/admin/verifications/:id approves Verified badge',
    verSubmitRes.status === 200 &&
      verSubmitRes.data?.verification?.status === 'pending' &&
      adminApproveRes.status === 200 &&
      adminApproveRes.data?.provider?.verification?.isIdentityVerified === true &&
      adminApproveRes.data?.provider?.phoneNumber === undefined
  );

  // Trust Report submit + Admin resolution
  const createReportRes = await apiJson('/api/reports', {
    method: 'POST',
    token: aliToken,
    body: {
      reportedUserId: String(kamran._id),
      reason: 'late_arrival',
      description: 'Automated test report for admin moderation queue verification.'
    }
  });
  tempReportId = createReportRes.data?.report?._id;

  const adminResolveReportRes = await apiJson(`/api/admin/reports/${tempReportId}`, {
    method: 'PATCH',
    token: adminToken,
    body: {
      status: 'dismissed',
      adminNotes: 'Automated test report verified and closed.'
    }
  });
  assertCheck(
    'POST /api/reports + Admin PATCH /api/admin/reports/:id resolves trust report cleanly',
    createReportRes.status === 201 &&
      adminResolveReportRes.status === 200 &&
      adminResolveReportRes.data?.report?.status === 'dismissed'
  );

  // Admin Overview, Users, Verifications & Reports privacy check
  const [adminOverviewRes, adminUsersRes, adminReportsRes] = await Promise.all([
    apiJson('/api/admin/overview', { token: adminToken }),
    apiJson('/api/admin/users', { token: adminToken }),
    apiJson('/api/admin/reports', { token: adminToken })
  ]);

  assertCheck(
    'GET /api/admin/overview returns live KPIs, 9-trade Recharts series & Rs. 0 policy',
    adminOverviewRes.status === 200 &&
      adminOverviewRes.data?.kpis?.totalProviders >= 24 &&
      adminOverviewRes.data?.kpis?.totalReviews >= 50 &&
      (adminOverviewRes.data?.charts?.categoryAnalytics || []).length === 9 &&
      adminOverviewRes.data?.platformPolicy?.commissionEnabled === false
  );

  assertCheck(
    'GET /api/admin/users and /api/admin/reports strip personal phoneNumber & email',
    adminUsersRes.status === 200 &&
      (adminUsersRes.data?.users || []).every((u) => u.phoneNumber === undefined && u.email === undefined) &&
      adminReportsRes.status === 200 &&
      (adminReportsRes.data?.reports || []).every(
        (r) =>
          r.reporter?.phoneNumber === undefined &&
          r.reportedUser?.phoneNumber === undefined
      )
  );
} finally {
  if (aliSocket) aliSocket.disconnect();
  if (ahmedSocket) ahmedSocket.disconnect();

  // Clean up all temporary test records so seeded DB remains 100% clean
  if (tempReviewId) await Review.findByIdAndDelete(tempReviewId);
  if (tempBookingId) await Booking.findByIdAndDelete(tempBookingId);
  await Booking.deleteMany({ scheduledDate: testDate });
  if (tempReportId) await Report.findByIdAndDelete(tempReportId);
  if (createdMsgIds.length > 0) await Message.deleteMany({ _id: { $in: createdMsgIds } });
  await Notification.deleteMany({ createdAt: { $gte: notifCleanupStart } });

  if (uploadedAudioDiskPath && fs.existsSync(uploadedAudioDiskPath)) {
    fs.unlinkSync(uploadedAudioDiskPath);
  }

  if (kamranSnapshot) {
    await User.findByIdAndUpdate(kamran._id, {
      $set: {
        verification: kamranSnapshot.verification,
        credibility: kamranSnapshot.credibility,
        accountStatus: kamranSnapshot.accountStatus
      }
    });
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

  // Re-sync Ahmed Khan's exact credibility metrics after removing temp review/booking
  await recalculateProviderCredibility(ahmed._id);

  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
}

console.log('\n----------------------------------------------------------------');
console.log(`  MASTER ALL-PHASES VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
console.log('----------------------------------------------------------------\n');

if (failed > 0) {
  process.exit(1);
}
