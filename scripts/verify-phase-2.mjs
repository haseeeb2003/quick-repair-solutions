import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const root = process.cwd();
const require = createRequire(path.join(root, 'backend', 'server.js'));
require('dotenv').config({ path: path.join(root, 'backend', '.env') });

const mongoose = require('mongoose');
const User = require(path.join(root, 'backend', 'models', 'User'));
const Service = require(path.join(root, 'backend', 'models', 'Service'));
const Booking = require(path.join(root, 'backend', 'models', 'Booking'));
const providersRouter = require(path.join(root, 'backend', 'routes', 'ustads'));
const servicesRouter = require(path.join(root, 'backend', 'routes', 'services'));
const bookingsRouter = require(path.join(root, 'backend', 'routes', 'bookings'));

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
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.includes(path.extname(entry.name))) {
      results.push(full);
    }
  }
  return results;
}

// Helper to invoke an Express Router handler in-process without network sockets
function invokeRouter(router, { method = 'GET', url = '/', query = {}, params = {}, body = {}, user = null }) {
  return new Promise((resolve, reject) => {
    const req = {
      method: method.toUpperCase(),
      url,
      originalUrl: url,
      path: url.split('?')[0],
      query,
      params,
      body,
      headers: user ? { authorization: 'Bearer test-bypass' } : {},
      user
    };

    // Bypass JWT header lookup when req.user is pre-injected for in-process testing
    const res = {
      statusCode: 200,
      headers: {},
      status(code) {
        this.statusCode = code;
        return this;
      },
      setHeader(k, v) {
        this.headers[k] = v;
      },
      json(payload) {
        resolve({ status: this.statusCode, data: payload });
        return this;
      }
    };

    router.handle(req, res, (err) => {
      if (err) reject(err);
      else resolve({ status: res.statusCode, data: null });
    });
  });
}

// Helper to invoke route stack layer directly with pre-authenticated req.user
async function callRouteHandler(router, method, routePath, { query = {}, params = {}, body = {}, user = null } = {}) {
  const layer = router.stack.find(
    (l) => l.route && l.route.path === routePath && l.route.methods[method.toLowerCase()]
  );
  if (!layer) {
    throw new Error(`Route ${method} ${routePath} not found in router`);
  }
  const handlers = layer.route.stack.map((s) => s.handle);
  // Last handler is the actual controller (skipping requireAuth middleware when user is passed directly)
  const controller = handlers[handlers.length - 1];

  return new Promise((resolve, reject) => {
    const req = { method, query, params, body, user, headers: {} };
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        resolve({ status: this.statusCode, data: payload });
        return this;
      }
    };
    Promise.resolve(controller(req, res)).catch(reject);
  });
}

console.log('\n====================================================');
console.log('  QUICKREPAIR — PHASE 2 GREEN-GATE SELF-INSPECTION');
console.log('====================================================\n');

// ---------------------------------------------------------
// 1. STATIC UI TERMINOLOGY & PRIVACY SCAN (src/)
// ---------------------------------------------------------
console.log('1. Scanning src/ for "Ustad" UI copy, tel: links & raw <audio controls>...');
const srcFiles = [
  ...walkFiles(path.join(root, 'src', 'i18n')),
  ...walkFiles(path.join(root, 'src', 'pages')),
  ...walkFiles(path.join(root, 'src', 'components')),
  ...walkFiles(path.join(root, 'src', 'context'))
];

const ustadUiLeaks = [];
const telLeaks = [];
const rawAudioControlsLeaks = [];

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
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    if (/tel:/i.test(line)) {
      telLeaks.push(`${rel}:${idx + 1}: ${line.trim()}`);
    }
    if (/<audio[^>]*\bcontrols\b/i.test(line)) {
      rawAudioControlsLeaks.push(`${rel}:${idx + 1}: ${line.trim()}`);
    }
    if (/استاد/.test(line)) {
      ustadUiLeaks.push(`${rel}:${idx + 1}: ${line.trim()}`);
    }

    // Check quoted strings & JSX text nodes for rendered "Ustad" word
    const cleaned = ALLOWED_INTERNAL_TOKENS.reduce(
      (acc, tok) => acc.split(tok).join(''),
      line
    );
    // Match JSX text between >...< or quoted UI strings
    const stringMatches = [
      ...(cleaned.match(/'[^']*'/g) || []),
      ...(cleaned.match(/"[^"]*"/g) || []),
      ...(cleaned.match(/>[^<{]+</g) || [])
    ];
    for (const seg of stringMatches) {
      if (/\bustad(s)?\b/i.test(seg)) {
        ustadUiLeaks.push(`${rel}:${idx + 1}: ${seg.trim()}`);
      }
    }
  });
}

assertCheck(
  '0 occurrences of "Ustad" / "استاد" in rendered UI copy (src/)',
  ustadUiLeaks.length === 0,
  ustadUiLeaks.slice(0, 5).join(' | ')
);
assertCheck(
  '0 occurrences of tel: direct phone links in src/',
  telLeaks.length === 0,
  telLeaks.join(' | ')
);
assertCheck(
  '0 raw <audio controls> browser bars in src/',
  rawAudioControlsLeaks.length === 0,
  rawAudioControlsLeaks.join(' | ')
);

// ---------------------------------------------------------
// 2. MONGODB SEEDED TERMINOLOGY & API PHONE PRIVACY CHECKS
// ---------------------------------------------------------
await mongoose.connect(process.env.MONGO_URI);
console.log('\n2. Auditing MongoDB seeded documents & API phone-number stripping...');

const allUsers = await User.find({}).lean();
const allServices = await Service.find({}).lean();

const dbUstadLeaks = [];
for (const u of allUsers) {
  const fields = [u.fullName, u.profession, u.bio, u.bioUr, u.credibility?.tier];
  if (fields.some((val) => val && (/\bustad(s)?\b/i.test(val) || /استاد/.test(val)))) {
    dbUstadLeaks.push(`User(${u.fullName})`);
  }
}
for (const s of allServices) {
  const faqStr = (s.faqs || []).map((f) => `${f.question} ${f.answer}`).join(' ');
  const fields = [s.title, s.titleUr, s.description, s.descriptionUr, faqStr];
  if (fields.some((val) => val && (/\bustad(s)?\b/i.test(val) || /استاد/.test(val)))) {
    dbUstadLeaks.push(`Service(${s.title})`);
  }
}

assertCheck(
  '0 occurrences of "Ustad" / "استاد" in MongoDB User & Service documents',
  dbUstadLeaks.length === 0,
  dbUstadLeaks.slice(0, 5).join(', ')
);

// Public /api/providers check
const provListRes = await invokeRouter(providersRouter, {
  method: 'GET',
  url: '/',
  query: { lat: '24.9207', lng: '67.0924', radiusKm: 'all', limit: '10' }
});
const providersList = provListRes.data?.providers || [];
assertCheck(
  'GET /api/providers returns nearby geo-ranked service providers',
  provListRes.status === 200 && providersList.length >= 6
);
assertCheck(
  'GET /api/providers strips phoneNumber & email from every provider',
  providersList.every((p) => p.phoneNumber === undefined && p.email === undefined)
);

// Public /api/providers/:id check
const sampleProvId = String(providersList[0]._id);
const provDetailRes = await callRouteHandler(providersRouter, 'GET', '/:id', {
  params: { id: sampleProvId },
  query: { lat: '24.9207', lng: '67.0924' }
});
assertCheck(
  'GET /api/providers/:id strips phoneNumber & email from public profile',
  provDetailRes.status === 200 &&
    provDetailRes.data?.provider?.phoneNumber === undefined &&
    provDetailRes.data?.provider?.email === undefined
);

// Public /api/services check
const srvListRes = await callRouteHandler(servicesRouter, 'GET', '/', {
  query: { lat: '24.9207', lng: '67.0924', radiusKm: 'all', limit: '10' }
});
const servicesList = srvListRes.data?.services || [];
assertCheck(
  'GET /api/services strips phoneNumber & email from embedded provider objects',
  srvListRes.status === 200 &&
    servicesList.length > 0 &&
    servicesList.every((s) => s.laborer?.phoneNumber === undefined && s.laborer?.email === undefined)
);

// ---------------------------------------------------------
// 3. FULL BOOKING LIFECYCLE + DOUBLE-BOOKING CONFLICT TEST
// ---------------------------------------------------------
console.log('\n3. Testing full Booking FSM lifecycle, busy-slots & phone privacy...');

const homeowner = await User.findOne({ email: 'ali.client@qrs.pk' });
const providerDoc = await User.findOne({ phoneNumber: '03001110004' });
const providerService = await Service.findOne({ laborer: providerDoc._id });

assertCheck(
  'Seeded Homeowner (Ali) and Service Provider (Ahmed Khan) exist',
  Boolean(homeowner && providerDoc)
);

// Verify existing seeded bookings exist & strip phoneNumber
const existingBookingsRes = await callRouteHandler(bookingsRouter, 'GET', '/', {
  query: {},
  user: homeowner
});
const seededBookings = existingBookingsRes.data?.bookings || [];
assertCheck(
  'GET /api/bookings returns seeded bookings for Homeowner Ali',
  existingBookingsRes.status === 200 && seededBookings.length >= 3
);
assertCheck(
  'GET /api/bookings strips phoneNumber & email from client and provider objects',
  seededBookings.every(
    (b) =>
      b.client?.phoneNumber === undefined &&
      b.client?.email === undefined &&
      b.provider?.phoneNumber === undefined &&
      b.provider?.email === undefined
  )
);

const testDate = '2028-11-20';
const testSlot = 'Morning (9 AM – 12 PM)';
await Booking.deleteMany({ scheduledDate: testDate });

const jobsBefore = providerDoc.credibility?.completedJobs || 0;
let tempBookingId = null;

try {
  // Step A: Create booking
  const createRes = await callRouteHandler(bookingsRouter, 'POST', '/', {
    user: homeowner,
    body: {
      providerId: String(providerDoc._id),
      serviceId: providerService ? String(providerService._id) : undefined,
      packageName: 'Visit & Fault Diagnosis',
      estimatedRatePkr: 500,
      urgency: 'scheduled',
      scheduledDate: testDate,
      timeSlot: testSlot,
      city: 'Karachi',
      area: 'Gulshan-e-Iqbal',
      addressLine: 'Test House 101, Block 13-D',
      landmark: 'Near Main Park',
      coordinates: [67.0924, 24.9207],
      problemNote: 'Automated Green-Gate lifecycle verification test'
    }
  });

  tempBookingId = createRes.data?.booking?._id;
  assertCheck(
    'POST /api/bookings creates requested booking with private phone stripped',
    createRes.status === 201 &&
      createRes.data?.booking?.status === 'requested' &&
      createRes.data?.booking?.provider?.phoneNumber === undefined
  );

  // Step B: Provider accepts booking
  const acceptRes = await callRouteHandler(bookingsRouter, 'PATCH', '/:id/status', {
    user: providerDoc,
    params: { id: String(tempBookingId) },
    body: { action: 'accept' }
  });
  assertCheck(
    'Provider accept transitions booking to "accepted"',
    acceptRes.status === 200 && acceptRes.data?.booking?.status === 'accepted'
  );

  // Step C: Busy-slots endpoint reports slot as occupied
  const busyRes = await callRouteHandler(bookingsRouter, 'GET', '/busy-slots/:providerId', {
    params: { providerId: String(providerDoc._id) },
    query: { date: testDate }
  });
  assertCheck(
    'GET /api/bookings/busy-slots/:providerId marks accepted window as busy',
    busyRes.status === 200 && (busyRes.data?.busySlots || []).includes(testSlot)
  );

  // Step D: Double-booking attempt on same date + window returns 409 Conflict
  const conflictRes = await callRouteHandler(bookingsRouter, 'POST', '/', {
    user: homeowner,
    body: {
      providerId: String(providerDoc._id),
      packageName: 'Visit & Fault Diagnosis',
      estimatedRatePkr: 500,
      urgency: 'scheduled',
      scheduledDate: testDate,
      timeSlot: testSlot,
      city: 'Karachi',
      area: 'Gulshan-e-Iqbal',
      addressLine: 'Test House 102, Block 13-D'
    }
  });
  assertCheck(
    'Double-booking same confirmed date & time window rejected with HTTP 409',
    conflictRes.status === 409
  );

  // Step E: Provider marks On My Way (en_route, etaMinutes: 25)
  const enRouteRes = await callRouteHandler(bookingsRouter, 'PATCH', '/:id/status', {
    user: providerDoc,
    params: { id: String(tempBookingId) },
    body: { action: 'en_route', etaMinutes: 25 }
  });
  assertCheck(
    'Provider en_route sets status="en_route" and etaMinutes=25',
    enRouteRes.status === 200 &&
      enRouteRes.data?.booking?.status === 'en_route' &&
      enRouteRes.data?.booking?.etaMinutes === 25
  );

  // Step F: Provider marks Arrived & Start Work (in_progress)
  const startRes = await callRouteHandler(bookingsRouter, 'PATCH', '/:id/status', {
    user: providerDoc,
    params: { id: String(tempBookingId) },
    body: { action: 'start_work' }
  });
  assertCheck(
    'Provider start_work transitions booking to "in_progress"',
    startRes.status === 200 && startRes.data?.booking?.status === 'in_progress'
  );

  // Step G: Provider marks Work Finished (work_done)
  const doneRes = await callRouteHandler(bookingsRouter, 'PATCH', '/:id/status', {
    user: providerDoc,
    params: { id: String(tempBookingId) },
    body: { action: 'work_done' }
  });
  assertCheck(
    'Provider work_done transitions booking to "work_done"',
    doneRes.status === 200 && doneRes.data?.booking?.status === 'work_done'
  );

  // Step H: Homeowner confirms completion (completed + completedJobs incremented)
  const completeRes = await callRouteHandler(bookingsRouter, 'PATCH', '/:id/status', {
    user: homeowner,
    params: { id: String(tempBookingId) },
    body: { action: 'complete' }
  });
  const refreshedProvider = await User.findById(providerDoc._id).lean();
  const jobsAfter = refreshedProvider.credibility?.completedJobs || 0;

  assertCheck(
    'Homeowner complete transitions to "completed" & increments provider completedJobs',
    completeRes.status === 200 &&
      completeRes.data?.booking?.status === 'completed' &&
      jobsAfter === jobsBefore + 1
  );
} finally {
  // Clean up temporary lifecycle test record & restore exact seeded completedJobs counter
  if (tempBookingId) {
    await Booking.findByIdAndDelete(tempBookingId);
  }
  await Booking.deleteMany({ scheduledDate: testDate });
  await User.findByIdAndUpdate(providerDoc._id, {
    $set: { 'credibility.completedJobs': jobsBefore }
  });
}

await mongoose.disconnect();

console.log('\n----------------------------------------------------');
console.log(`  PHASE 2 VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('----------------------------------------------------\n');

if (failed > 0) {
  process.exit(1);
}
