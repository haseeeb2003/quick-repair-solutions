import path from 'path';
import { createRequire } from 'module';

const root = process.cwd();
const require = createRequire(path.join(root, 'backend', 'server.js'));
require('dotenv').config({ path: path.join(root, 'backend', '.env') });

const mongoose = require('mongoose');
const User = require(path.join(root, 'backend', 'models', 'User'));
const Service = require(path.join(root, 'backend', 'models', 'Service'));
const Booking = require(path.join(root, 'backend', 'models', 'Booking'));

function cleanUstadText(str, replacement = 'Service Provider') {
  if (!str) return str;
  return String(str)
    .replace(/\bUstads\b/gi, 'Service Providers')
    .replace(/\bUstad\s+/gi, '')
    .replace(/\s+\bUstad\b/gi, ` ${replacement}`)
    .replace(/\bUstad\b/gi, replacement)
    .replace(/استاد/g, 'سروس پرووائیڈر')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

await mongoose.connect(process.env.MONGO_URI);

const users = await User.find({});
for (const u of users) {
  if (u.role === 'laborer' || u.role === 'serviceProvider') {
    u.fullName = String(u.fullName || '')
      .replace(/^Ustad\s+/i, '')
      .replace(/\s+Ustad$/i, '')
      .replace(/\s+Steel & Welding Ustad$/i, ' Ali')
      .replace(/\s+Bijli Ustad$/i, ' Siddiqui')
      .replace(/\s+Sanitary Ustad$/i, ' Malik')
      .replace(/\s+Cooling Ustad$/i, ' Malik')
      .replace(/\s+Woodcraft Ustad$/i, ' Ahmed')
      .replace(/\s+Deco & Paint Ustad$/i, ' Hussain')
      .replace(/\s+Heating & Plumbing Ustad$/i, ' Shah')
      .replace(/\s+Appliance & Geyser Ustad$/i, ' Iqbal')
      .replace(/\s+Plumber & Motor Ustad$/i, '')
      .replace(/\s+AC & Fridge Ustad$/i, ' Hassan')
      .replace(/\s+Raj Mistri$/i, ' Hussain')
      .trim();

    u.profession = cleanUstadText(u.profession, 'Specialist');
    u.bio = cleanUstadText(u.bio, 'service provider');
    u.bioUr = cleanUstadText(u.bioUr, 'سروس پرووائیڈر');
    if (u.credibility?.tier === 'Trusted Ustad') u.credibility.tier = 'Trusted Pro';
    if (u.credibility?.tier === 'New Worker') u.credibility.tier = 'New Provider';
    await u.save();
  }
}

const services = await Service.find({}).populate('laborer', 'fullName');
for (const s of services) {
  s.title = cleanUstadText(s.title, 'Specialist');
  if (s.laborer?.fullName && s.title.includes(' by ')) {
    const prefix = s.title.split(' by ')[0];
    s.title = `${prefix} by ${s.laborer.fullName}`;
  }
  s.titleUr = cleanUstadText(s.titleUr);
  s.description = String(s.description || '')
    .replace(/with Ustad/gi, 'with your Service Provider')
    .replace(/the Ustad/gi, 'the Service Provider')
    .replace(/\bUstad\b/gi, 'Service Provider');
  s.descriptionUr = cleanUstadText(s.descriptionUr);
  if (Array.isArray(s.faqs)) {
    s.faqs = s.faqs.map((f) => ({
      question: String(f.question || '').replace(/\bUstad\b/gi, 'Service Provider'),
      answer: String(f.answer || '').replace(/\bUstad\b/gi, 'Service Provider')
    }));
  }
  await s.save();
}

// Seed realistic sample bookings for Homeowner Ali & Service Provider Ahmed Khan
const ali = await User.findOne({ email: 'ali.client@qrs.pk' });
const sana = await User.findOne({ email: 'sana.client@qrs.pk' });
const ahmed = await User.findOne({ phoneNumber: '03001110004' });
const jabbar = await User.findOne({ phoneNumber: '03001110005' });
const wazeer = await User.findOne({ phoneNumber: '03001110006' });

if (ali && ahmed && jabbar && wazeer) {
  const ahmedSrv = await Service.findOne({ laborer: ahmed._id });
  const jabbarSrv = await Service.findOne({ laborer: jabbar._id });
  const wazeerSrv = await Service.findOne({ laborer: wazeer._id });

  const today = new Date().toISOString().split('T')[0];
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = tomorrowDate.toISOString().split('T')[0];

  await Booking.deleteMany({});
  await Booking.insertMany([
    {
      bookingCode: 'QR-1041',
      client: ali._id,
      provider: ahmed._id,
      service: ahmedSrv?._id || null,
      serviceTitle: ahmedSrv?.title || 'House Wiring & Breaker Panel Service',
      tradeCategory: 'electrical',
      packageName: 'Standard Repair Job',
      estimatedRatePkr: 1500,
      urgency: 'scheduled',
      scheduledDate: today,
      timeSlot: 'Afternoon (12 PM – 4 PM)',
      city: 'Karachi',
      area: 'Gulshan-e-Iqbal',
      addressLine: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal',
      landmark: 'Near Practical Center',
      clientLocation: { type: 'Point', coordinates: [67.0931, 24.9212] },
      problemNote: 'Main distribution board breaker keeps tripping when kitchen appliances run.',
      status: 'en_route',
      etaMinutes: 20,
      expectedArrivalAt: new Date(Date.now() + 20 * 60 * 1000),
      timeline: [
        { status: 'requested', label: 'Booking requested by homeowner', actorRole: 'client' },
        { status: 'accepted', label: 'Confirmed by service provider', actorRole: 'provider' },
        { status: 'en_route', label: 'Service provider on the way (ETA ~20 mins)', actorRole: 'provider' }
      ]
    },
    {
      bookingCode: 'QR-1042',
      client: sana ? sana._id : ali._id,
      provider: ahmed._id,
      service: ahmedSrv?._id || null,
      serviceTitle: ahmedSrv?.title || 'UPS & Solar Inverter Checkup',
      tradeCategory: 'electrical',
      packageName: 'Visit & Fault Diagnosis',
      estimatedRatePkr: 500,
      urgency: 'scheduled',
      scheduledDate: tomorrow,
      timeSlot: 'Morning (9 AM – 12 PM)',
      city: 'Karachi',
      area: 'DHA & Clifton',
      addressLine: '44-C, Lane 6, Bukhari Commercial, DHA Phase 6',
      landmark: 'Opposite Meezan Bank',
      clientLocation: { type: 'Point', coordinates: [67.0581, 24.8051] },
      problemNote: 'Hybrid solar inverter battery backup changeover delay checkup needed.',
      status: 'requested',
      timeline: [
        { status: 'requested', label: 'Booking requested by homeowner', actorRole: 'client' }
      ]
    },
    {
      bookingCode: 'QR-1039',
      client: ali._id,
      provider: jabbar._id,
      service: jabbarSrv?._id || null,
      serviceTitle: jabbarSrv?.title || 'Pipe Leak & Water Motor Service',
      tradeCategory: 'plumbing',
      packageName: 'Visit & Fault Diagnosis',
      estimatedRatePkr: 500,
      urgency: 'scheduled',
      scheduledDate: tomorrow,
      timeSlot: 'Evening (4 PM – 8 PM)',
      city: 'Karachi',
      area: 'Gulshan-e-Iqbal',
      addressLine: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal',
      landmark: 'Near Practical Center',
      clientLocation: { type: 'Point', coordinates: [67.0931, 24.9212] },
      problemNote: 'Overhead tank automatic float switch & kitchen mixer tap dripping.',
      status: 'accepted',
      timeline: [
        { status: 'requested', label: 'Booking requested by homeowner', actorRole: 'client' },
        { status: 'accepted', label: 'Confirmed by service provider', actorRole: 'provider' }
      ]
    },
    {
      bookingCode: 'QR-1035',
      client: ali._id,
      provider: wazeer._id,
      service: wazeerSrv?._id || null,
      serviceTitle: wazeerSrv?.title || 'Split Inverter AC Service',
      tradeCategory: 'ac_hvac',
      packageName: 'Standard Repair Job',
      estimatedRatePkr: 1800,
      urgency: 'scheduled',
      scheduledDate: today,
      timeSlot: 'Morning (9 AM – 12 PM)',
      city: 'Karachi',
      area: 'Gulshan-e-Iqbal',
      addressLine: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal',
      landmark: 'Near Practical Center',
      clientLocation: { type: 'Point', coordinates: [67.0931, 24.9212] },
      problemNote: '1.5-ton DC Inverter split AC indoor unit chemical wash & pressure check.',
      status: 'completed',
      timeline: [
        { status: 'requested', label: 'Booking requested by homeowner', actorRole: 'client' },
        { status: 'accepted', label: 'Confirmed by service provider', actorRole: 'provider' },
        { status: 'work_done', label: 'Work marked finished', actorRole: 'provider' },
        { status: 'completed', label: 'Job confirmed completed by homeowner', actorRole: 'client' }
      ]
    }
  ]);
  console.log('Seeded 4 realistic bookings across Homeowner & Service Provider accounts!');
}

console.log('Completed in-place Service Provider terminology migration cleanly!');
await mongoose.disconnect();
