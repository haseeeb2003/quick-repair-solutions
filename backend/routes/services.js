const express = require('express');
const mongoose = require('mongoose');
const Service = require('../models/Service');
const { HARD_LABOR_TRADES, haversineKm } = require('../config/tradesAndLocations');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/services — Proximity + Filter Search for Hard-Labor Service Packages
router.get('/', async (req, res) => {
  try {
    const {
      lat,
      lng,
      radiusKm = '25',
      category,
      city,
      q,
      emergency,
      availableNow,
      minRating,
      maxPrice,
      laborerId,
      includePaused,
      sort = 'smart_match',
      limit = '40'
    } = req.query;

    const match =
      includePaused === 'true' && laborerId && mongoose.Types.ObjectId.isValid(laborerId)
        ? {}
        : { isActive: true };
    if (laborerId && mongoose.Types.ObjectId.isValid(laborerId)) {
      match.laborer = new mongoose.Types.ObjectId(laborerId);
    }
    if (category && category !== 'all') {
      match.category = category;
    }
    if (city && city !== 'all') {
      match.city = new RegExp(`^${String(city).trim()}$`, 'i');
    }
    if (emergency === 'true') {
      match.emergencySameDay = true;
    }
    if (maxPrice && !Number.isNaN(Number(maxPrice))) {
      match.startingPricePkr = { $lte: Number(maxPrice) };
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim(), 'i');
      match.$or = [
        { title: regex },
        { description: regex },
        { subSkills: regex },
        { area: regex },
        { city: regex }
      ];
    }

    const hasGeo =
      lat !== undefined &&
      lng !== undefined &&
      lat !== '' &&
      lng !== '' &&
      !Number.isNaN(Number(lat)) &&
      !Number.isNaN(Number(lng));

    let items = [];
    if (hasGeo) {
      const parsedLat = Number(lat);
      const parsedLng = Number(lng);
      const parsedRadius =
        radiusKm === 'all' || Number(radiusKm) <= 0 ? null : Number(radiusKm) * 1000;

      items = await Service.aggregate([
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [parsedLng, parsedLat] },
            distanceField: 'distanceMeters',
            spherical: true,
            query: match,
            ...(parsedRadius ? { maxDistance: parsedRadius } : {})
          }
        },
        { $limit: 120 },
        {
          $lookup: {
            from: 'users',
            localField: 'laborer',
            foreignField: '_id',
            as: 'laborerDoc'
          }
        },
        { $unwind: '$laborerDoc' }
      ]);

      const normRadiusKm = parsedRadius ? parsedRadius / 1000 : 30;
      items = items.map((srv) => {
        const lab = srv.laborerDoc;
        delete lab.password;
        delete lab.phoneNumber;
        delete lab.email;
        delete lab.resetOtpCode;
        delete lab.resetOtpExpiresAt;
        const distanceKm = Math.round((srv.distanceMeters / 1000) * 10) / 10;
        const proximityScore = Math.max(0, 100 - (distanceKm / Math.max(normRadiusKm, 10)) * 100);
        const credScore = lab.credibility?.score ?? 70;
        const availBoost = lab.isAvailableNow ? 10 : 0;
        return {
          ...srv,
          laborer: lab,
          laborerDoc: undefined,
          distanceKm,
          smartMatchScore:
            Math.round((0.45 * proximityScore + 0.45 * credScore + availBoost) * 10) / 10
        };
      });
    } else {
      const docs = await Service.find(match)
        .populate(
          'laborer',
          'fullName avatarUrl primaryTrade profession skills city area isAvailableNow credibility verification voiceBioUrl startingVisitFeePkr location'
        )
        .limit(120)
        .lean();

      items = docs
        .filter((d) => d.laborer)
        .map((srv) => ({
          ...srv,
          distanceKm: null,
          smartMatchScore:
            (srv.laborer?.credibility?.score ?? 70) + (srv.laborer?.isAvailableNow ? 10 : 0)
        }));
    }

    if (availableNow === 'true') {
      items = items.filter((s) => s.laborer?.isAvailableNow);
    }
    if (minRating && !Number.isNaN(Number(minRating))) {
      items = items.filter(
        (s) => (s.laborer?.credibility?.averageRating ?? s.averageRating ?? 0) >= Number(minRating)
      );
    }

    if (sort === 'nearest' && hasGeo) {
      items.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    } else if (sort === 'credibility') {
      items.sort(
        (a, b) =>
          (b.laborer?.credibility?.score ?? 0) - (a.laborer?.credibility?.score ?? 0)
      );
    } else if (sort === 'price_low') {
      items.sort((a, b) => (a.startingPricePkr ?? 0) - (b.startingPricePkr ?? 0));
    } else if (sort === 'price_high') {
      items.sort((a, b) => (b.startingPricePkr ?? 0) - (a.startingPricePkr ?? 0));
    } else {
      items.sort((a, b) => b.smartMatchScore - a.smartMatchScore);
    }

    const maxItems = Math.min(Number(limit) || 40, 100);
    return res.json({
      count: Math.min(items.length, maxItems),
      hasGeo,
      services: items.slice(0, maxItems)
    });
  } catch (err) {
    console.error('GET /api/services error:', err);
    return res.status(500).json({ error: 'Failed to load service listings' });
  }
});

// GET /api/services/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Service not found' });
    }
    const service = await Service.findById(id)
      .populate(
        'laborer',
        'fullName avatarUrl primaryTrade profession skills bio bioUr voiceBioUrl experienceYears startingVisitFeePkr city area isAvailableNow workingHours serviceRadiusKm location credibility verification portfolioPhotos workHistoryHighlights'
      )
      .lean();

    if (!service || !service.laborer) {
      return res.status(404).json({ error: 'Service not found' });
    }

    const { lat, lng } = req.query;
    if (lat && lng && service.location?.coordinates?.length === 2) {
      service.distanceKm = haversineKm(
        Number(lat),
        Number(lng),
        service.location.coordinates[1],
        service.location.coordinates[0]
      );
    } else {
      service.distanceKm = null;
    }

    const moreFromUstad = await Service.find({
      laborer: service.laborer._id,
      _id: { $ne: service._id },
      isActive: true
    })
      .limit(4)
      .lean();

    return res.json({ service, moreFromUstad });
  } catch (err) {
    console.error('GET /api/services/:id error:', err);
    return res.status(500).json({ error: 'Failed to load service details' });
  }
});

// POST /api/services — Create Hard-Labor Service Listing
router.post('/', requireAuth, async (req, res) => {
  try {
    const role = req.user.normalizedRole();
    if (role !== 'laborer' && role !== 'admin') {
      return res.status(403).json({ error: 'Only registered skilled laborers can publish services' });
    }

    const {
      title,
      titleUr,
      category,
      subSkills,
      description,
      descriptionUr,
      voiceDescriptionUrl,
      packages,
      addons,
      galleryUrls,
      faqs,
      emergencySameDay = true,
      coveredAreas
    } = req.body;

    const validTrade = HARD_LABOR_TRADES.find((t) => t.id === (category || req.user.primaryTrade));
    if (!validTrade) {
      return res.status(400).json({ error: 'Please select a valid hard-labor trade category' });
    }
    if (!title || !description) {
      return res.status(400).json({ error: 'Service title and description are required' });
    }

    const finalPackages =
      Array.isArray(packages) && packages.length > 0
        ? packages
        : [
            {
              tierKey: 'visit_diagnosis',
              tierName: 'Visit & Fault Diagnosis',
              description: 'On-site inspection and labor estimate.',
              estimatedPricePkr: req.user.startingVisitFeePkr || validTrade.defaultVisitFeePkr,
              estimatedDuration: '30 - 60 mins',
              includedItems: ['Doorstep Visit', 'Fault Inspection']
            }
          ];

    const minPrice = Math.min(...finalPackages.map((p) => Number(p.estimatedPricePkr) || 500));

    const service = await Service.create({
      laborer: req.user._id,
      title: String(title).trim(),
      titleUr: titleUr || '',
      category: validTrade.id,
      subSkills: Array.isArray(subSkills) ? subSkills : [],
      description: String(description).trim(),
      descriptionUr: descriptionUr || '',
      voiceDescriptionUrl: voiceDescriptionUrl || '',
      startingPricePkr: minPrice,
      packages: finalPackages,
      addons: Array.isArray(addons) ? addons : [],
      galleryUrls:
        Array.isArray(galleryUrls) && galleryUrls.length > 0 ? galleryUrls : [validTrade.image],
      faqs: Array.isArray(faqs) ? faqs : [],
      emergencySameDay: Boolean(emergencySameDay),
      city: req.user.city,
      area: req.user.area,
      coveredAreas:
        Array.isArray(coveredAreas) && coveredAreas.length > 0 ? coveredAreas : [req.user.area],
      location: req.user.location
    });

    return res.status(201).json({ service });
  } catch (err) {
    console.error('POST /api/services error:', err);
    return res.status(400).json({ error: err.message || 'Could not create service' });
  }
});

// PATCH /api/services/:id
router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ error: 'Service not found' });
    if (
      String(service.laborer) !== String(req.user._id) &&
      req.user.normalizedRole() !== 'admin'
    ) {
      return res.status(403).json({ error: 'Not authorized to edit this service' });
    }

    const fields = [
      'title',
      'titleUr',
      'category',
      'subSkills',
      'description',
      'descriptionUr',
      'voiceDescriptionUrl',
      'packages',
      'addons',
      'galleryUrls',
      'faqs',
      'emergencySameDay',
      'coveredAreas',
      'isActive'
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) service[f] = req.body[f];
    }
    if (Array.isArray(service.packages) && service.packages.length > 0) {
      service.startingPricePkr = Math.min(
        ...service.packages.map((p) => Number(p.estimatedPricePkr) || 500)
      );
    }

    await service.save();
    return res.json({ service });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Could not update service' });
  }
});

// DELETE /api/services/:id
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ error: 'Service not found' });
    if (
      String(service.laborer) !== String(req.user._id) &&
      req.user.normalizedRole() !== 'admin'
    ) {
      return res.status(403).json({ error: 'Not authorized to delete this service' });
    }
    await service.deleteOne();
    return res.json({ deleted: true });
  } catch (err) {
    return res.status(500).json({ error: 'Could not delete service' });
  }
});

module.exports = router;
