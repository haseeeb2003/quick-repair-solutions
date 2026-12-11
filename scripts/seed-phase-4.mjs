import path from 'path';
import { createRequire } from 'module';

const root = process.cwd();
const require = createRequire(path.join(root, 'backend', 'server.js'));
require('dotenv').config({ path: path.join(root, 'backend', '.env') });

const mongoose = require('mongoose');
const User = require(path.join(root, 'backend', 'models', 'User'));
const Service = require(path.join(root, 'backend', 'models', 'Service'));
const Booking = require(path.join(root, 'backend', 'models', 'Booking'));
const Review = require(path.join(root, 'backend', 'models', 'Review'));
const Report = require(path.join(root, 'backend', 'models', 'Report'));
const ContactTicket = require(path.join(root, 'backend', 'models', 'ContactTicket'));
const { HARD_LABOR_TRADES } = require(path.join(root, 'backend', 'config', 'tradesAndLocations'));
const { recalculateProviderCredibility } = require(
  path.join(root, 'backend', 'utils', 'credibilityEngine')
);

await mongoose.connect(process.env.MONGO_URI);

const clients = await User.find({ role: { $in: ['client', 'user'] } }).sort({ createdAt: 1 });
const providers = await User.find({ role: { $in: ['laborer', 'serviceProvider'] } }).sort({
  phoneNumber: 1
});

if (clients.length === 0 || providers.length === 0) {
  throw new Error('Seeded clients and providers are required before running Phase 4 seed');
}

const ali = clients.find((c) => c.email === 'ali.client@qrs.pk') || clients[0];
const sana = clients.find((c) => c.email === 'sana.client@qrs.pk') || clients[1] || ali;
const ahmed = providers.find((p) => p.phoneNumber === '03001110004') || providers[0];
const wazeer = providers.find((p) => p.phoneNumber === '03001110006') || providers[2];

// Clean prior Phase 4 seeded collections idempotently
await Review.deleteMany({});
await Report.deleteMany({});

const ENDORSEMENT_POOL = [
  'Solved First Visit',
  'On-Time Arrival',
  'Transparent Direct Rate',
  'Neat & Courteous',
  'Proper Tools & Skill'
];

const TRADE_REVIEW_TEMPLATES = {
  electrical: [
    'Traced the concealed DB panel short circuit in 25 minutes with a digital clamp meter. Neat cable dressing and very fair direct labor charge.',
    'Installed our 5kW hybrid solar changeover and surge protector cleanly. Arrived right on the promised ETA window.',
    'Replaced burnt main breaker and balanced room phase loads properly. Polite behavior and left the corridor spotless.'
  ],
  plumbing: [
    'Fixed the concealed PPRC hot-water leak and calibrated the overhead tank float switch on the first visit.',
    'Installed bathroom mixer taps and cleared the main kitchen drain line without damaging a single floor tile.',
    'Prompt arrival with complete pipe-welding machine. Honest direct rate agreed upfront.'
  ],
  ac_hvac: [
    'Full pressure-jacket chemical wash on two 1.5-ton DC Inverter ACs. Zero water splash indoors and cooling restored immediately.',
    'Diagnosed inverter PCB sensor fault accurately instead of suggesting costly unnecessary part replacement.',
    'Vacuum-tested copper lines and topped up genuine R410A refrigerant. Very professional technician.'
  ],
  carpentry: [
    'Replaced sagging kitchen cabinet hydraulic hinges and planed two swollen wooden doors smoothly.',
    'Fitted main entrance smart mortise lock with clean chisel work and cleaned all wood dust afterward.'
  ],
  masonry: [
    'Laser-leveled bathroom replacement tiles and sealed roof parapet seepage joints neatly.',
    'Repaired kitchen granite counter joint and damp wall plaster with proper chemical bonding.'
  ],
  painting: [
    'Treated damp living-room wall with seepage putty and applied two clean coats of silk emulsion without paint drips.',
    'Polished solid wood dining doors and patched gypsum ceiling corners seamlessly.'
  ],
  welding: [
    'Brought portable welding unit and reinforced main iron gate hinge on-site within an hour.',
    'Fabricated heavy-gauge elevated solar frame with rust-primer finish right on schedule.'
  ],
  appliances: [
    'Replaced front-load washing machine drain pump and cleared error code on first visit.',
    'Serviced instant gas geyser burner and thermostat safely before winter peak.'
  ],
  cleaning_labor: [
    'Dewatered and scrubbed both underground and roof water tanks thoroughly with antibacterial rinse.',
    'Deep-shampooed 7-seater lounge sofa set — dried clean and fresh by evening.'
  ]
};

const PROVIDER_REPLIES = [
  'Thank you very much for trusting my work! Always available on QuickRepair whenever your household needs assistance.',
  'JazakAllah for the kind review and appreciation. Glad everything is running smoothly!',
  'Much appreciated! Happy to deliver punctual, clean service in your neighborhood.'
];

const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

// 1. Seed 44 Verified 4-Pillar Reviews across Top & Regional Service Providers
const reviewsToInsert = [];

// Link a verified review directly to completed booking QR-1035 (Ali -> Wazeer Ali)
const booking1035 = await Booking.findOne({ bookingCode: 'QR-1035' });
const wazeerService = await Service.findOne({ laborer: wazeer._id });

if (booking1035) {
  const rev1035Id = new mongoose.Types.ObjectId();
  reviewsToInsert.push({
    _id: rev1035Id,
    booking: booking1035._id,
    bookingCode: booking1035.bookingCode,
    service: booking1035.service || wazeerService?._id || null,
    serviceTitle: `${booking1035.packageName} · ${booking1035.serviceTitle}`,
    tradeCategory: 'ac_hvac',
    reviewer: ali._id,
    reviewee: wazeer._id,
    city: 'Karachi',
    area: 'Gulshan-e-Iqbal',
    overallRating: 5.0,
    subRatings: { skillQuality: 5, punctuality: 5, behavior: 5, fairPricing: 5 },
    endorsementTags: ['Solved First Visit', 'On-Time Arrival', 'Neat & Courteous'],
    comment:
      'Used full waterproof jacket for indoor split AC chemical wash — zero mess on walls and cooling feels brand new.',
    workPhotos: ['/assets/trades/ac_hvac.webp'],
    providerReply: {
      text: PROVIDER_REPLIES[0],
      repliedAt: daysAgo(1)
    },
    isVerifiedBooking: true,
    createdAt: daysAgo(2),
    updatedAt: daysAgo(1)
  });

  booking1035.isReviewed = true;
  booking1035.review = rev1035Id;
  await booking1035.save();
}

// Ensure Ali Raza ALSO has 1 completed, UNREVIEWED booking (#QR-1036 with Ahmed Khan) so "Leave Verified Review" can be tested immediately on /dashboard!
const ahmedService = await Service.findOne({ laborer: ahmed._id });
const yesterdayIso = daysAgo(1).toISOString().split('T')[0];

await Booking.findOneAndUpdate(
  { bookingCode: 'QR-1036' },
  {
    $set: {
      bookingCode: 'QR-1036',
      client: ali._id,
      provider: ahmed._id,
      service: ahmedService?._id || null,
      serviceTitle: ahmedService?.title || 'House Wiring & Breaker Panel Service',
      tradeCategory: 'electrical',
      packageName: 'Visit & Fault Diagnosis',
      estimatedRatePkr: 500,
      urgency: 'scheduled',
      scheduledDate: yesterdayIso,
      timeSlot: 'Evening (4 PM – 8 PM)',
      city: 'Karachi',
      area: 'Gulshan-e-Iqbal',
      addressLine: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal',
      landmark: 'Near Practical Center',
      clientLocation: { type: 'Point', coordinates: [67.0931, 24.9212] },
      problemNote: 'Voltage fluctuation check on lounge UPS changeover switch.',
      status: 'completed',
      isReviewed: false,
      review: null,
      timeline: [
        { status: 'requested', label: 'Booking requested by homeowner', actorRole: 'client' },
        { status: 'accepted', label: 'Confirmed by service provider', actorRole: 'provider' },
        { status: 'work_done', label: 'Work marked finished', actorRole: 'provider' },
        { status: 'completed', label: 'Job confirmed completed by homeowner', actorRole: 'client' }
      ]
    }
  },
  { upsert: true, new: true }
);

// Generate 43 additional verified reviews distributed across all 26 Service Providers
let revCounter = 0;
for (let i = 0; i < providers.length; i++) {
  const prov = providers[i];
  const tradeMeta =
    HARD_LABOR_TRADES.find((t) => t.id === prov.primaryTrade) || HARD_LABOR_TRADES[0];
  const provSrv = await Service.findOne({ laborer: prov._id }).lean();
  const templates = TRADE_REVIEW_TEMPLATES[prov.primaryTrade] || TRADE_REVIEW_TEMPLATES.electrical;

  // Give top Karachi/Lahore/Islamabad providers 2-4 detailed reviews, others 1-2 reviews (total ~44 reviews)
  const numForProvider = i < 6 ? 3 : i < 18 ? 2 : 1;

  for (let k = 0; k < numForProvider; k++) {
    const reviewer = clients[(i + k) % clients.length];
    const highPerformer = (prov.credibility?.score || 85) >= 88;
    const skill = highPerformer ? 5 : k === 0 ? 5 : 4;
    const punct = highPerformer ? (k === 2 ? 4 : 5) : 4;
    const behav = 5;
    const price = k === 1 && !highPerformer ? 4 : 5;
    const overall =
      Math.round((0.4 * skill + 0.25 * punct + 0.2 * behav + 0.15 * price) * 10) / 10;

    const tags = [
      ENDORSEMENT_POOL[(i + k) % ENDORSEMENT_POOL.length],
      ENDORSEMENT_POOL[(i + k + 2) % ENDORSEMENT_POOL.length]
    ];
    if (highPerformer) tags.push('Solved First Visit');

    reviewsToInsert.push({
      booking: null,
      bookingCode: `QR-${2100 + revCounter}`,
      service: provSrv?._id || null,
      serviceTitle: provSrv?.title || `${tradeMeta.nameEn} Visit`,
      tradeCategory: prov.primaryTrade,
      reviewer: reviewer._id,
      reviewee: prov._id,
      city: prov.city,
      area: prov.area,
      overallRating: overall,
      subRatings: {
        skillQuality: skill,
        punctuality: punct,
        behavior: behav,
        fairPricing: price
      },
      endorsementTags: Array.from(new Set(tags)),
      comment: templates[k % templates.length],
      workPhotos: k === 0 ? [tradeMeta.image] : [],
      ...(k === 0 &&
        i < 12 && {
          providerReply: {
            text: PROVIDER_REPLIES[i % PROVIDER_REPLIES.length],
            repliedAt: daysAgo(2 + i)
          }
        }),
      isVerifiedBooking: true,
      createdAt: daysAgo(3 + revCounter),
      updatedAt: daysAgo(3 + revCounter)
    });

    revCounter++;
  }

  // Ensure every provider also has 2 crisp portfolioPhotos on their profile
  if (!prov.portfolioPhotos || prov.portfolioPhotos.length < 2) {
    prov.portfolioPhotos = [
      {
        url: tradeMeta.image,
        caption: `${tradeMeta.nameEn} completed project in ${prov.area}, ${prov.city}`
      },
      {
        url: '/assets/hero/hero-craftsmen.webp',
        caption: `On-site diagnostic & repair tools — ${prov.fullName}`
      }
    ];
    await prov.save();
  }
}

await Review.insertMany(reviewsToInsert);

// 2. Seed 3 Pending Verification Submissions for Admin Verification Queue
const pendingPhones = [
  {
    phone: '03001110011',
    doc: '/assets/trades/appliances.webp',
    note: 'CNIC Front & Federal B Area Appliance Workshop Card'
  },
  {
    phone: '03001110019',
    doc: '/assets/trades/masonry.webp',
    note: 'CNIC & 14-Year Masonry / Tile Trade Reference'
  },
  {
    phone: '03001110027',
    doc: '/assets/trades/plumbing.webp',
    note: 'CNIC & Qasimabad Sanitary Workshop Verification Photo'
  }
];

for (const item of pendingPhones) {
  await User.updateOne(
    { phoneNumber: item.phone },
    {
      $set: {
        'verification.isIdentityVerified': false,
        'verification.status': 'pending',
        'verification.documentUrls': [item.doc],
        'verification.badgeLabel': item.note
      }
    }
  );
}

// 3. Seed 3 Realistic Trust Reports & 2 Contact Support Inquiries for /admin
const rizwan = providers.find((p) => p.phoneNumber === '03001110014') || providers[10];
const shakeel = providers.find((p) => p.phoneNumber === '03001110029') || providers[25];

await Report.insertMany([
  {
    reporter: sana._id,
    reportedUser: rizwan._id,
    bookingCode: 'QR-1988',
    reason: 'late_arrival',
    description:
      'Provider arrived 55 minutes after the afternoon window without updating the in-app ETA chip.',
    status: 'open',
    createdAt: daysAgo(1)
  },
  {
    reporter: clients[2] ? clients[2]._id : ali._id,
    reportedUser: shakeel._id,
    bookingCode: 'QR-1994',
    reason: 'pricing_dispute',
    description:
      'Requested clarification on extra tank dewatering pump helper charges after site visit.',
    status: 'open',
    createdAt: daysAgo(2)
  },
  {
    reporter: ali._id,
    reportedUser: rizwan._id,
    bookingCode: 'QR-1910',
    reason: 'other',
    description: 'Rescheduled due to rain — resolved amicably via QuickRepair messages.',
    status: 'dismissed',
    adminNotes: 'Confirmed mutual reschedule in booking timeline; no penalty applied.',
    resolvedAt: daysAgo(6),
    createdAt: daysAgo(7)
  }
]);

const existingTickets = await ContactTicket.countDocuments({});
if (existingTickets < 2) {
  await ContactTicket.insertMany([
    {
      name: ' Tariq Mehmood (Homeowner)',
      phoneOrEmail: 'tariq.home@example.com',
      roleType: 'client',
      category: 'City Expansion',
      subject: 'Requesting verified AC & Solar providers in Multan',
      message: 'Would love to see QuickRepair launch neighborhood pins in Multan Cantt & Bosan Road soon.',
      status: 'open'
    },
    {
      name: 'Nadeem Appliance Mechanic',
      phoneOrEmail: '03001110011',
      roleType: 'laborer',
      category: 'Provider Verification',
      subject: 'Submitted workshop photo for Verified checkmark',
      message: 'Uploaded my Federal B Area workshop card in the Credibility & Verification tab. Kindly review.',
      status: 'open'
    }
  ]);
}

// 4. Run Dynamic Credibility Recalculation across all providers so scores & Service counters sync
for (const prov of providers) {
  await recalculateProviderCredibility(prov._id);
}

console.log(
  `Phase 4 Seed Complete: ${reviewsToInsert.length} Verified 4-Pillar Reviews, 3 Pending Verifications, 3 Trust Reports & Recalculated Credibility Scores!`
);
await mongoose.disconnect();
