import path from 'path';
import { createRequire } from 'module';

const root = process.cwd();
const require = createRequire(path.join(root, 'backend', 'server.js'));
require('dotenv').config({ path: path.join(root, 'backend', '.env') });

const mongoose = require('mongoose');
const User = require(path.join(root, 'backend', 'models', 'User'));
const Service = require(path.join(root, 'backend', 'models', 'Service'));

await mongoose.connect(process.env.MONGO_URI);

// Remove automated test account if present
const testUser = await User.findOne({ phoneNumber: '03009998877' });
if (testUser) {
  await Service.deleteMany({ laborer: testUser._id });
  await testUser.deleteOne();
  console.log('Cleaned up automated test user Ustad Bilal Test');
}

// Deterministically assign all 8 unique realistic portraits sorted by phoneNumber
const laborers = await User.find({ role: { $in: ['laborer', 'serviceProvider'] } }).sort({
  phoneNumber: 1
});

for (let i = 0; i < laborers.length; i++) {
  const u = laborers[i];
  u.avatarUrl = `/assets/avatars/ustad-${(i % 8) + 1}.webp`;
  await u.save();

  // If a laborer has 2+ services, vary the 2nd service cover photo so cards look distinct
  const srvs = await Service.find({ laborer: u._id }).sort({ createdAt: 1 });
  if (srvs.length >= 2) {
    srvs[1].galleryUrls = ['/assets/hero/hero-craftsmen.webp'];
    await srvs[1].save();
  }
}

console.log(`Assigned distinct portraits across ${laborers.length} Ustads!`);
await mongoose.disconnect();
