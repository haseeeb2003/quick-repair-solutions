import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const root = process.cwd();
const require = createRequire(path.join(root, 'backend', 'server.js'));

require('dotenv').config({ path: path.join(root, 'backend', '.env') });
const mongoose = require('mongoose');
const User = require(path.join(root, 'backend', 'models', 'User'));
const Service = require(path.join(root, 'backend', 'models', 'Service'));
const { HARD_LABOR_TRADES, PAKISTAN_LOCATIONS } = require(
  path.join(root, 'backend', 'config', 'tradesAndLocations')
);
const { normalizePhone } = require(
  path.join(root, 'backend', 'middleware', 'authMiddleware')
);

let failures = 0;
function assert(cond, label) {
  if (cond) {
    console.log(`  [PASS] ${label}`);
  } else {
    console.error(`  [FAIL] ${label}`);
    failures++;
  }
}

async function run() {
  console.log('=== QRS Phase 1 Green-Gate Verification ===');

  // 1. Check all brand & WebP assets exist on disk and are lightweight
  const requiredAssets = [
    'public/brand/qrs-mark.svg',
    'public/brand/qrs-logo-light.svg',
    'public/brand/qrs-logo-dark.svg',
    'public/brand/default-avatar.svg',
    'public/assets/hero/hero-craftsmen.webp',
    ...HARD_LABOR_TRADES.map((t) => `public${t.image}`)
  ];

  for (const rel of requiredAssets) {
    const full = path.join(root, rel);
    const exists = fs.existsSync(full);
    const sizeKb = exists ? Math.round((fs.statSync(full).size / 1024) * 10) / 10 : 0;
    assert(exists && sizeKb > 0 && sizeKb < 200, `Asset ${rel} exists and is fast (${sizeKb} KB)`);
  }

  // 2. Check legacy secrets & bloated CRA files are removed
  assert(!fs.existsSync(path.join(root, 'src', '.env')), 'Duplicate src/.env removed');
  assert(!fs.existsSync(path.join(root, 'public', 'Images')), 'Bloated 16MB public/Images removed');

  // 3. Check strictly 9 Hard-Labor Trades & Pakistani geo directory
  assert(HARD_LABOR_TRADES.length === 9, '9 Hard-Labor Skilled Trades configured (0 digital skills)');
  assert(PAKISTAN_LOCATIONS.length >= 6, 'Pakistani Cities & Neighborhoods geo directory loaded');
  assert(normalizePhone('+92 300-1110004') === '03001110004', 'Pakistani mobile phone normalizer works');
  assert(
    process.env.PLATFORM_COMMISSION_ENABLED === 'false',
    'PLATFORM_COMMISSION_ENABLED=false sleeping flag configured'
  );

  // 4. Connect to MongoDB & verify seeded records + 2dsphere proximity index
  await mongoose.connect(process.env.MONGO_URI);
  const laborerCount = await User.countDocuments({ role: 'laborer' });
  const clientCount = await User.countDocuments({ role: 'client' });
  const adminCount = await User.countDocuments({ role: 'admin' });
  const serviceCount = await Service.countDocuments({ isActive: true });

  assert(laborerCount >= 24, `Seeded >= 24 hard-labor Ustads (actual: ${laborerCount})`);
  assert(clientCount >= 6, `Seeded >= 6 homeowner clients (actual: ${clientCount})`);
  assert(adminCount >= 1, `Seeded Admin account (actual: ${adminCount})`);
  assert(serviceCount >= 30, `Seeded >= 30 3-tier services (actual: ${serviceCount})`);

  // 5. Verify $geoNear proximity ranking around Gulshan-e-Iqbal, Karachi
  const nearbyKarachi = await User.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [67.0924, 24.9207] },
        distanceField: 'distanceMeters',
        spherical: true,
        maxDistance: 15000,
        query: { role: 'laborer' }
      }
    }
  ]);

  assert(
    nearbyKarachi.length >= 5,
    `$geoNear found ${nearbyKarachi.length} Ustads within 15km of Gulshan, Karachi`
  );
  assert(
    nearbyKarachi[0].city === 'Karachi' && nearbyKarachi[0].distanceMeters < 1000,
    `Closest Ustad is in Gulshan, Karachi (${Math.round(nearbyKarachi[0].distanceMeters)}m away)`
  );

  // Verify every seeded laborer avatar path exists on disk
  const allLaborers = await User.find({ role: 'laborer' }).select('avatarUrl').lean();
  const missingAvatars = allLaborers.filter(
    (u) => !fs.existsSync(path.join(root, 'public', u.avatarUrl))
  );
  assert(missingAvatars.length === 0, 'Every seeded Ustad avatar SVG exists on disk');

  await mongoose.disconnect();

  if (failures > 0) {
    console.error(`\nPhase 1 Verification FAILED with ${failures} issue(s).`);
    process.exit(1);
  }
  console.log('\nALL PHASE 1 AUTOMATED CHECKS PASSED 100% GREEN!');
}

run().catch((err) => {
  console.error('Verification fatal error:', err);
  process.exit(1);
});
