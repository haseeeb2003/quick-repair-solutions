const express = require('express');
const User = require('../models/User');
const Review = require('../models/Review');
const { haversineKm } = require('../config/tradesAndLocations');

const router = express.Router();

// GET /api/leaderboard — Competitive city & trade rankings (strictly 0 phoneNumber/email leaks!)
router.get('/', async (req, res) => {
  try {
    const { city = 'all', category = 'all', lat, lng, limit = '25' } = req.query;

    const match = {
      role: { $in: ['laborer', 'serviceProvider'] },
      accountStatus: { $ne: 'suspended' }
    };

    if (city && city !== 'all') {
      match.city = new RegExp(`^${String(city).trim()}$`, 'i');
    }
    if (category && category !== 'all') {
      match.primaryTrade = category;
    }

    const providers = await User.find(match)
      .select(
        '-password -phoneNumber -email -resetOtpCode -resetOtpExpiresAt -savedLaborers -savedServices'
      )
      .lean();

    const providerIds = providers.map((p) => p._id);

    // Aggregate top endorsement tag per provider from verified Reviews
    const tagAgg = await Review.aggregate([
      { $match: { reviewee: { $in: providerIds } } },
      { $unwind: '$endorsementTags' },
      {
        $group: {
          _id: { provider: '$reviewee', tag: '$endorsementTags' },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const topTagByProvider = new Map();
    for (const row of tagAgg) {
      const pid = String(row._id.provider);
      if (!topTagByProvider.has(pid)) {
        topTagByProvider.set(pid, { tag: row._id.tag, count: row.count });
      }
    }

    const hasGeo =
      lat !== undefined &&
      lng !== undefined &&
      lat !== '' &&
      lng !== '' &&
      !Number.isNaN(Number(lat)) &&
      !Number.isNaN(Number(lng));

    const scored = providers.map((p) => {
      const cred = p.credibility || {};
      const score = cred.score ?? 72;
      const avg = cred.averageRating ?? 0;
      const jobs = cred.completedJobs ?? 0;
      const verifiedBoost = p.verification?.isIdentityVerified ? 2 : 0;

      const distanceKm =
        hasGeo && p.location?.coordinates?.length === 2
          ? haversineKm(
              Number(lat),
              Number(lng),
              p.location.coordinates[1],
              p.location.coordinates[0]
            )
          : null;

      // Competitive merit rank index
      const rankPoints =
        Math.round(
          (score * 1.0 + avg * 4.2 + Math.min(jobs, 120) * 0.08 + verifiedBoost) * 100
        ) / 100;

      return {
        ...p,
        distanceKm,
        topEndorsement: topTagByProvider.get(String(p._id)) || null,
        rankPoints
      };
    });

    scored.sort((a, b) => {
      if (b.rankPoints !== a.rankPoints) return b.rankPoints - a.rankPoints;
      return (b.credibility?.completedJobs || 0) - (a.credibility?.completedJobs || 0);
    });

    const maxItems = Math.min(Number(limit) || 25, 50);
    const leaders = scored.slice(0, maxItems).map((item, idx) => ({
      ...item,
      rank: idx + 1
    }));

    return res.json({
      count: leaders.length,
      city,
      category,
      leaders
    });
  } catch (err) {
    console.error('GET /api/leaderboard error:', err);
    return res.status(500).json({ error: 'Failed to load service provider leaderboard' });
  }
});

module.exports = router;
