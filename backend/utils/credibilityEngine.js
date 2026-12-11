const User = require('../models/User');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Report = require('../models/Report');

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function round1(val) {
  return Math.round(val * 10) / 10;
}

/**
 * Recalculates a Service Provider's 4-pillar ratings, Bayesian confidence score,
 * repeat-client count, 0-100% Account Credibility Score, automatic Tier standing,
 * and syncs package averages onto Service documents.
 */
async function recalculateProviderCredibility(providerId) {
  const provider = await User.findById(providerId);
  if (!provider || !['laborer', 'serviceProvider'].includes(provider.role)) {
    return null;
  }

  const [reviews, bookings, warningCount] = await Promise.all([
    Review.find({ reviewee: provider._id }).lean(),
    Booking.find({ provider: provider._id }).select('client status').lean(),
    Report.countDocuments({
      reportedUser: provider._id,
      status: 'resolved_warning'
    })
  ]);

  const existingCred = provider.credibility || {};
  const reviewCount = reviews.length;

  let avgSkill = existingCred.subRatings?.skillQuality || 0;
  let avgPunctuality = existingCred.subRatings?.punctuality || 0;
  let avgBehavior = existingCred.subRatings?.behavior || 0;
  let avgPricing = existingCred.subRatings?.fairPricing || 0;
  let weightedAverageRating = existingCred.averageRating || 0;

  if (reviewCount > 0) {
    const sums = reviews.reduce(
      (acc, r) => {
        const sr = r.subRatings || {};
        acc.skill += Number(sr.skillQuality || r.overallRating || 4.8);
        acc.punct += Number(sr.punctuality || r.overallRating || 4.8);
        acc.behav += Number(sr.behavior || r.overallRating || 4.8);
        acc.price += Number(sr.fairPricing || r.overallRating || 4.8);
        return acc;
      },
      { skill: 0, punct: 0, behav: 0, price: 0 }
    );

    avgSkill = round1(sums.skill / reviewCount);
    avgPunctuality = round1(sums.punct / reviewCount);
    avgBehavior = round1(sums.behav / reviewCount);
    avgPricing = round1(sums.price / reviewCount);

    // 4-Pillar weighted rating (Skill 40%, Punctuality 25%, Professionalism 20%, Fair Pricing 15%)
    weightedAverageRating = round1(
      0.4 * avgSkill + 0.25 * avgPunctuality + 0.2 * avgBehavior + 0.15 * avgPricing
    );
  }

  // Booking metrics & true distinct repeat-client count
  const completedBookings = bookings.filter((b) => b.status === 'completed');
  const cancelledOrDeclined = bookings.filter((b) =>
    ['cancelled', 'declined'].includes(b.status)
  );

  const clientVisitMap = new Map();
  for (const b of completedBookings) {
    const cid = String(b.client);
    clientVisitMap.set(cid, (clientVisitMap.get(cid) || 0) + 1);
  }
  const liveRepeatClients = Array.from(clientVisitMap.values()).filter((cnt) => cnt >= 2).length;

  // Preserve historical baseline floor if seeded provider has prior historical visits
  const totalReviews = Math.max(reviewCount, existingCred.totalReviews || 0);
  const completedJobs = Math.max(completedBookings.length, existingCred.completedJobs || 0);
  const repeatClients = Math.max(liveRepeatClients, existingCred.repeatClients || 0);

  // Bayesian Confidence Rating (prior C=4 reviews at m=4.55 stars)
  const C = 4;
  const m = 4.55;
  const effectiveRating = weightedAverageRating > 0 ? weightedAverageRating : m;
  const bayesianRating =
    (totalReviews * effectiveRating + C * m) / (totalReviews + C);

  // 1. Star Confidence Component (max 55 pts)
  const starPoints = clamp(((bayesianRating - 2.5) / 2.5) * 55, 18, 55);

  // 2. Booking Completion Reliability Component (max 20 pts)
  const totalTracked = completedJobs + cancelledOrDeclined.length;
  const completionRatio =
    totalTracked > 0 ? completedJobs / totalTracked : 0.92;
  const volumeFactor = Math.min(1, 0.55 + Math.min(completedJobs, 30) / 65);
  const completionPoints = clamp(completionRatio * 20 * volumeFactor, 8, 20);

  // 3. On-Time & ETA Reliability Component (max 15 pts)
  const onTimeRate =
    avgPunctuality > 0
      ? clamp(Math.round((avgPunctuality / 5) * 100), 65, 100)
      : existingCred.onTimeRate || 95;
  const onTimePoints = clamp((onTimeRate / 100) * 15, 6, 15);

  // 4. Identity & Trade Verification Bonus (10 pts)
  const isVerified = Boolean(provider.verification?.isIdentityVerified);
  const verificationPoints = isVerified ? 10 : 3;

  // 5. Official Warning / Account Status Penalty
  const warningPenalty =
    warningCount * 8 + (provider.accountStatus === 'warning' ? 6 : 0);

  const finalScore = clamp(
    Math.round(
      starPoints + completionPoints + onTimePoints + verificationPoints - warningPenalty
    ),
    25,
    99
  );

  // Automatic Tier Assignment
  let tier = 'New Provider';
  if (finalScore >= 90 && completedJobs >= 15 && weightedAverageRating >= 4.7) {
    tier = 'Top Rated Pro';
  } else if (finalScore >= 80 && completedJobs >= 6) {
    tier = 'Trusted Pro';
  } else if (finalScore >= 65 && (completedJobs >= 2 || isVerified)) {
    tier = 'Verified Skilled';
  }

  provider.credibility = {
    score: finalScore,
    tier,
    averageRating: weightedAverageRating,
    totalReviews,
    completedJobs,
    repeatClients,
    onTimeRate,
    responseRate: existingCred.responseRate || 98,
    avgResponseMinutes: existingCred.avgResponseMinutes || 9,
    subRatings: {
      skillQuality: avgSkill,
      punctuality: avgPunctuality,
      behavior: avgBehavior,
      fairPricing: avgPricing
    }
  };

  // Update recent workHistoryHighlights from latest 3 verified reviews so legacy views stay synced
  if (reviewCount > 0) {
    const latestThree = await Review.find({ reviewee: provider._id })
      .populate('reviewer', 'fullName')
      .sort({ createdAt: -1 })
      .limit(3)
      .lean();

    provider.workHistoryHighlights = latestThree.map((rev) => ({
      clientName: rev.reviewer?.fullName || 'Verified Homeowner',
      area: rev.area || provider.area,
      jobTitle: rev.serviceTitle || provider.profession,
      rating: Math.round(rev.overallRating || 5),
      comment: rev.comment || (rev.endorsementTags || []).join(' · ') || 'Verified service visit',
      completedDate: new Date(rev.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
      })
    }));
  }

  await provider.save();

  // Sync updated ratings & counts onto provider's Service listings
  await Service.updateMany(
    { laborer: provider._id },
    {
      $set: {
        averageRating: weightedAverageRating > 0 ? weightedAverageRating : 4.8,
        reviewsCount: totalReviews,
        bookingsCount: completedJobs
      }
    }
  );

  return provider.credibility;
}

/**
 * Generates plain-language bilingual (English & Urdu) coaching guidance for a Service Provider
 * based on their 4-pillar sub-ratings, verification status, and next-tier thresholds.
 */
function buildProviderGrowthCoach(providerDoc) {
  const cred = providerDoc?.credibility || {};
  const subs = cred.subRatings || {};
  const isVerified = Boolean(providerDoc?.verification?.isIdentityVerified);
  const score = cred.score ?? 74;
  const jobs = cred.completedJobs ?? 0;
  const tier = cred.tier || 'New Provider';

  const pillars = [
    {
      key: 'skillQuality',
      labelEn: 'Skill & Finish Quality',
      labelUr: 'ہنر اور کام کی صفائی',
      val: subs.skillQuality || 0,
      tipEn: 'Double-check load/leak testing before handover and upload 2–3 clear photos of your finished work.',
      tipUr: 'کام مکمل کرنے کے بعد تسلی بخش ٹیسٹنگ کریں اور اپنے صاف کام کی تصاویر پورٹ فولیو میں لگائیں۔'
    },
    {
      key: 'punctuality',
      labelEn: 'Punctuality & ETA Accuracy',
      labelUr: 'وقت کی پابندی اور بروقت آمد',
      val: subs.punctuality || 0,
      tipEn: 'Use the 1-tap Live ETA chips (15m / 30m) in QuickRepair Messages as soon as you leave so homeowners never wait.',
      tipUr: 'روانہ ہوتے ہی میسجز میں ایک کلک سے اپنی متوقع آمد (ETA) اپ ڈیٹ کریں تاکہ گاہک کو انتظار نہ کرنا پڑے۔'
    },
    {
      key: 'behavior',
      labelEn: 'Professionalism & Neatness',
      labelUr: 'اخلاق اور صفائی ستھرائی',
      val: subs.behavior || 0,
      tipEn: 'Clean the work spot before leaving and reply politely to client reviews using the 1-tap thank-you chips.',
      tipUr: 'کام کی جگہ صاف رکھیں اور گاہک کے ریویو پر شکریہ کا جواب ضرور دیں۔'
    },
    {
      key: 'fairPricing',
      labelEn: 'Transparent Direct Pricing',
      labelUr: 'مناسب اور واضح اجرت',
      val: subs.fairPricing || 0,
      tipEn: 'Confirm the exact labor and spare-part estimate right after doorstep diagnosis before starting major work.',
      tipUr: 'معائنہ کرنے کے فوراً بعد کام شروع کرنے سے پہلے مزدوری اور سامان کا واضح تخمینہ بتا دیں۔'
    }
  ];

  const hasRatings = pillars.some((p) => p.val > 0);
  const sorted = [...pillars].sort((a, b) => b.val - a.val);
  const strongest = hasRatings ? sorted[0] : pillars[0];
  const focusArea = hasRatings ? sorted[sorted.length - 1] : pillars[1];

  let nextTier = 'Top Rated Pro';
  let targetScore = 90;
  let targetJobs = 15;

  if (tier === 'New Provider') {
    nextTier = 'Verified Skilled';
    targetScore = 65;
    targetJobs = 2;
  } else if (tier === 'Verified Skilled') {
    nextTier = 'Trusted Pro';
    targetScore = 80;
    targetJobs = 6;
  } else if (tier === 'Trusted Pro') {
    nextTier = 'Top Rated Pro';
    targetScore = 90;
    targetJobs = 15;
  }

  const pointsNeeded = Math.max(0, targetScore - score);
  const jobsNeeded = Math.max(0, targetJobs - jobs);

  const actionStepsEn = [];
  const actionStepsUr = [];

  if (!isVerified) {
    actionStepsEn.push(
      'Submit your CNIC or workshop photo below to earn the Verified badge and an instant +10% credibility boost.'
    );
    actionStepsUr.push(
      'تصدیق شدہ بیج اور کریڈیبلٹی اسکور میں فوری 10 فیصد اضافے کے لیے اپنا شناختی کارڈ یا دکان کی تصویر جمع کروائیں۔'
    );
  }
  actionStepsEn.push(focusArea.tipEn);
  actionStepsUr.push(focusArea.tipUr);

  if (tier !== 'Top Rated Pro') {
    actionStepsEn.push(
      `Reach ${targetScore}% credibility and ${targetJobs} completed visits (${pointsNeeded} pts & ${jobsNeeded} visits remaining) to unlock ${nextTier}.`
    );
    actionStepsUr.push(
      `${nextTier} درجہ حاصل کرنے کے لیے ${targetScore}% اسکور اور ${targetJobs} مکمل وزٹس تک پہنچیں۔`
    );
  } else {
    actionStepsEn.push(
      'You hold Top Rated Pro status — keep your Live Availability active to stay ranked at the top of nearby searches.'
    );
    actionStepsUr.push(
      'آپ ٹاپ ریٹڈ پرو درجے پر فائز ہیں — قریبی تلاش میں سب سے اوپر رہنے کے لیے اپنی دستیابی آن رکھیں۔'
    );
  }

  return {
    currentTier: tier,
    nextTier,
    score,
    targetScore,
    completedJobs: jobs,
    targetJobs,
    pointsNeeded,
    jobsNeeded,
    isVerified,
    strongestPillar: {
      labelEn: strongest.labelEn,
      labelUr: strongest.labelUr,
      score: strongest.val
    },
    focusPillar: {
      labelEn: focusArea.labelEn,
      labelUr: focusArea.labelUr,
      score: focusArea.val
    },
    actionStepsEn,
    actionStepsUr,
    speechSummaryEn: `Your credibility score is ${score} percent and your current standing is ${tier}. Your strongest pillar is ${strongest.labelEn}. Focus next on ${focusArea.labelEn}: ${actionStepsEn.join(' ')}`,
    speechSummaryUr: `آپ کا کریڈیبلٹی اسکور ${score} فیصد ہے۔ ${actionStepsUr.join(' ')}`
  };
}

module.exports = {
  recalculateProviderCredibility,
  buildProviderGrowthCoach
};
