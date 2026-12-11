const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Service = require('../models/Service');
const { haversineKm } = require('../config/tradesAndLocations');
const { serializeUser } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/ustads — Proximity + Credibility Smart Ranking Search
router.get('/', async (req, res) => {
  try {
    const {
      lat,
      lng,
      radiusKm = '25',
      category,
      city,
      q,
      availableNow,
      verifiedOnly,
      minRating,
      sort = 'smart_match',
      limit = '40'
    } = req.query;

    const hasGeo =
      lat !== undefined &&
      lng !== undefined &&
      lat !== '' &&
      lng !== '' &&
      !Number.isNaN(Number(lat)) &&
      !Number.isNaN(Number(lng));

    const baseMatch = {
      role: { $in: ['laborer', 'serviceProvider'] },
      accountStatus: 'active'
    };

    if (category && category !== 'all') {
      baseMatch.primaryTrade = category;
    }
    if (city && city !== 'all') {
      baseMatch.city = new RegExp(`^${String(city).trim()}$`, 'i');
    }
    if (availableNow === 'true') {
      baseMatch.isAvailableNow = true;
    }
    if (verifiedOnly === 'true') {
      baseMatch['verification.isIdentityVerified'] = true;
    }
    if (minRating && !Number.isNaN(Number(minRating))) {
      baseMatch['credibility.averageRating'] = { $gte: Number(minRating) };
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim(), 'i');
      baseMatch.$or = [
        { fullName: regex },
        { profession: regex },
        { primaryTrade: regex },
        { skills: regex },
        { area: regex },
        { city: regex },
        { bio: regex }
      ];
    }

    const maxItems = Math.min(Number(limit) || 40, 100);
    let docs = [];

    if (hasGeo) {
      const parsedLat = Number(lat);
      const parsedLng = Number(lng);
      const parsedRadius =
        radiusKm === 'all' || Number(radiusKm) <= 0 ? null : Number(radiusKm) * 1000;

      const geoStage = {
        $geoNear: {
          near: { type: 'Point', coordinates: [parsedLng, parsedLat] },
          distanceField: 'distanceMeters',
          spherical: true,
          query: baseMatch,
          ...(parsedRadius ? { maxDistance: parsedRadius } : {})
        }
      };

      docs = await User.aggregate([
        geoStage,
        { $project: { password: 0, phoneNumber: 0, email: 0, resetOtpCode: 0, resetOtpExpiresAt: 0 } },
        { $limit: 120 }
      ]);

      const normRadiusKm = parsedRadius ? parsedRadius / 1000 : 30;
      docs = docs.map((u) => {
        const distanceKm = Math.round((u.distanceMeters / 1000) * 10) / 10;
        const proximityScore = Math.max(0, 100 - (distanceKm / Math.max(normRadiusKm, 10)) * 100);
        const credScore = u.credibility?.score ?? 70;
        const availBoost = u.isAvailableNow ? 10 : 0;
        const speedScore = Math.max(0, 100 - (u.credibility?.avgResponseMinutes ?? 15) * 2);
        const smartMatchScore =
          Math.round(
            (0.45 * proximityScore + 0.4 * credScore + availBoost + 0.05 * speedScore) * 10
          ) / 10;
        return {
          ...u,
          role: 'laborer',
          distanceKm,
          smartMatchScore
        };
      });
    } else {
      const rawUsers = await User.find(baseMatch)
        .select('-password -phoneNumber -email -resetOtpCode -resetOtpExpiresAt')
        .limit(120)
        .lean();

      docs = rawUsers.map((u) => ({
        ...u,
        role: 'laborer',
        distanceKm: null,
        smartMatchScore:
          (u.credibility?.score ?? 70) + (u.isAvailableNow ? 10 : 0)
      }));
    }

    // Apply requested sort
    if (sort === 'nearest' && hasGeo) {
      docs.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    } else if (sort === 'credibility') {
      docs.sort((a, b) => (b.credibility?.score ?? 0) - (a.credibility?.score ?? 0));
    } else if (sort === 'rate_low') {
      docs.sort((a, b) => (a.startingVisitFeePkr ?? 500) - (b.startingVisitFeePkr ?? 500));
    } else {
      docs.sort((a, b) => b.smartMatchScore - a.smartMatchScore);
    }

    const sliced = docs.slice(0, maxItems);
    const laborerIds = sliced.map((u) => u._id);
    const services = await Service.find({
      laborer: { $in: laborerIds },
      isActive: true
    })
      .select('laborer title startingPricePkr category packages galleryUrls emergencySameDay')
      .lean();

    const serviceByLaborer = new Map();
    for (const srv of services) {
      const key = String(srv.laborer);
      if (!serviceByLaborer.has(key)) serviceByLaborer.set(key, []);
      serviceByLaborer.get(key).push(srv);
    }

    const enriched = sliced.map((u) => {
      const list = serviceByLaborer.get(String(u._id)) || [];
      return {
        ...u,
        servicesCount: list.length,
        featuredService: list[0] || null
      };
    });

    return res.json({
      count: enriched.length,
      hasGeo,
      providers: enriched,
      ustads: enriched
    });
  } catch (err) {
    console.error('GET /api/providers error:', err);
    return res.status(500).json({ error: 'Failed to search nearby service providers' });
  }
});

// GET /api/providers/:id — Full Public Service Provider Profile (Phone strictly stripped!)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Service provider profile not found' });
    }
    const user = await User.findById(id);
    if (!user || !['laborer', 'serviceProvider'].includes(user.role)) {
      return res.status(404).json({ error: 'Service provider profile not found' });
    }

    const services = await Service.find({ laborer: user._id, isActive: true })
      .sort({ createdAt: -1 })
      .lean();

    const serialized = serializeUser(user);
    delete serialized.phoneNumber;
    delete serialized.email;
    const { lat, lng } = req.query;
    if (lat && lng && user.location?.coordinates?.length === 2) {
      serialized.distanceKm = haversineKm(
        Number(lat),
        Number(lng),
        user.location.coordinates[1],
        user.location.coordinates[0]
      );
    } else {
      serialized.distanceKm = null;
    }

    return res.json({
      provider: serialized,
      ustad: serialized,
      services
    });
  } catch (err) {
    console.error('GET /api/providers/:id error:', err);
    return res.status(500).json({ error: 'Failed to load service provider profile' });
  }
});

module.exports = router;
