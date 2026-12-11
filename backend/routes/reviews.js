const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { requireAuth } = require('../middleware/authMiddleware');
const { recalculateProviderCredibility } = require('../utils/credibilityEngine');
const { createAndEmitNotification } = require('../realtime/socketHub');

const router = express.Router();

// Strictly exclude phoneNumber and email on all public review objects
const SAFE_REVIEWER_FIELDS = 'fullName avatarUrl city area';

function clampStar(val) {
  const n = Number(val);
  if (Number.isNaN(n)) return 5;
  return Math.min(5, Math.max(1, Math.round(n)));
}

// POST /api/reviews — Submit a 4-pillar verified review on a completed booking
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      bookingId,
      subRatings = {},
      endorsementTags = [],
      comment = '',
      voiceReviewUrl = '',
      workPhotos = []
    } = req.body;

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: 'Valid completed bookingId is required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (String(booking.client) !== String(req.user._id)) {
      return res.status(403).json({
        error: 'Only the homeowner who placed this booking can submit a verified review'
      });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({
        error: 'Reviews unlock only after the job is confirmed completed'
      });
    }

    if (booking.isReviewed) {
      return res.status(409).json({
        error: 'You have already submitted a verified review for this booking'
      });
    }

    const cleanSubs = {
      skillQuality: clampStar(subRatings.skillQuality ?? req.body.overallRating ?? 5),
      punctuality: clampStar(subRatings.punctuality ?? req.body.overallRating ?? 5),
      behavior: clampStar(subRatings.behavior ?? req.body.overallRating ?? 5),
      fairPricing: clampStar(subRatings.fairPricing ?? req.body.overallRating ?? 5)
    };

    const weightedOverall =
      Math.round(
        (0.4 * cleanSubs.skillQuality +
          0.25 * cleanSubs.punctuality +
          0.2 * cleanSubs.behavior +
          0.15 * cleanSubs.fairPricing) *
          10
      ) / 10;

    const cleanTags = Array.isArray(endorsementTags)
      ? endorsementTags.map((t) => String(t).trim()).filter(Boolean).slice(0, 5)
      : [];

    const cleanPhotos = Array.isArray(workPhotos)
      ? workPhotos.map((u) => String(u).trim()).filter(Boolean).slice(0, 4)
      : [];

    const review = await Review.create({
      booking: booking._id,
      bookingCode: booking.bookingCode,
      service: booking.service || null,
      serviceTitle: `${booking.packageName} · ${booking.serviceTitle}`,
      tradeCategory: booking.tradeCategory,
      reviewer: req.user._id,
      reviewee: booking.provider,
      city: booking.city,
      area: booking.area,
      overallRating: weightedOverall,
      subRatings: cleanSubs,
      endorsementTags: cleanTags,
      comment: String(comment || '').trim(),
      voiceReviewUrl: String(voiceReviewUrl || '').trim(),
      workPhotos: cleanPhotos,
      isVerifiedBooking: true
    });

    booking.isReviewed = true;
    booking.review = review._id;
    await booking.save();

    // Append verified finished-work photos to provider's portfolio gallery
    if (cleanPhotos.length > 0) {
      const additions = cleanPhotos.map((url) => ({
        url,
        caption: `${booking.packageName} in ${booking.area} (Verified Client Photo)`
      }));
      await User.findByIdAndUpdate(booking.provider, {
        $push: { portfolioPhotos: { $each: additions, $slice: -16 } }
      });
    }

    const updatedCredibility = await recalculateProviderCredibility(booking.provider);

    await createAndEmitNotification({
      recipientId: booking.provider,
      actorId: req.user._id,
      type: 'new_review',
      title: `New ${weightedOverall}★ verified review from ${req.user.fullName}`,
      body:
        String(comment || '').trim().slice(0, 110) ||
        cleanTags.join(' · ') ||
        `Booking #${booking.bookingCode} reviewed`,
      linkUrl: `/provider/${booking.provider}`
    }).catch(() => {});

    const populated = await Review.findById(review._id)
      .populate('reviewer', SAFE_REVIEWER_FIELDS)
      .lean();

    return res.status(201).json({
      review: populated,
      updatedCredibility
    });
  } catch (err) {
    console.error('POST /api/reviews error:', err);
    return res.status(400).json({ error: err.message || 'Could not submit review' });
  }
});

// GET /api/reviews/provider/:providerId — Public 5-star histogram, 4-pillar summary & verified reviews
router.get('/provider/:providerId', async (req, res) => {
  try {
    const { providerId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(providerId)) {
      return res.status(404).json({ error: 'Invalid provider ID' });
    }

    const filter = { reviewee: providerId };
    if (req.query.serviceId && mongoose.Types.ObjectId.isValid(req.query.serviceId)) {
      // Include reviews for this specific service OR general reviews for this provider so package pages always show rich social proof
      filter.$or = [
        { service: req.query.serviceId },
        { reviewee: providerId }
      ];
    }

    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const allForStats = await Review.find({ reviewee: providerId }).lean();
    const reviews = await Review.find({ reviewee: providerId })
      .populate('reviewer', SAFE_REVIEWER_FIELDS)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const histogram = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    const tagMap = new Map();
    const sums = { overall: 0, skillQuality: 0, punctuality: 0, behavior: 0, fairPricing: 0 };

    for (const r of allForStats) {
      const roundedStar = Math.min(5, Math.max(1, Math.round(r.overallRating || 5)));
      histogram[roundedStar] = (histogram[roundedStar] || 0) + 1;
      sums.overall += r.overallRating || 5;
      sums.skillQuality += r.subRatings?.skillQuality || r.overallRating || 5;
      sums.punctuality += r.subRatings?.punctuality || r.overallRating || 5;
      sums.behavior += r.subRatings?.behavior || r.overallRating || 5;
      sums.fairPricing += r.subRatings?.fairPricing || r.overallRating || 5;

      for (const tag of r.endorsementTags || []) {
        tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
      }
    }

    const count = allForStats.length;
    const topTags = Array.from(tagMap.entries())
      .map(([tag, cnt]) => ({ tag, count: cnt }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const summary = {
      totalVerifiedReviews: count,
      averageRating: count > 0 ? Math.round((sums.overall / count) * 10) / 10 : 0,
      histogram,
      subRatings:
        count > 0
          ? {
              skillQuality: Math.round((sums.skillQuality / count) * 10) / 10,
              punctuality: Math.round((sums.punctuality / count) * 10) / 10,
              behavior: Math.round((sums.behavior / count) * 10) / 10,
              fairPricing: Math.round((sums.fairPricing / count) * 10) / 10
            }
          : null,
      topTags
    };

    return res.json({ summary, reviews });
  } catch (err) {
    console.error('GET /api/reviews/provider/:providerId error:', err);
    return res.status(500).json({ error: 'Failed to load verified reviews' });
  }
});

// POST /api/reviews/:id/reply — Service Provider posts public response
router.post('/:id/reply', requireAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Review not found' });
    }
    const text = String(req.body.text || '').trim();
    if (!text) {
      return res.status(400).json({ error: 'Reply text cannot be empty' });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    if (
      String(review.reviewee) !== String(req.user._id) &&
      req.user.normalizedRole() !== 'admin'
    ) {
      return res.status(403).json({ error: 'Only the reviewed service provider can post a reply' });
    }

    review.providerReply = {
      text: text.slice(0, 500),
      repliedAt: new Date()
    };
    await review.save();

    await createAndEmitNotification({
      recipientId: review.reviewer,
      actorId: req.user._id,
      type: 'new_review',
      title: `${req.user.fullName} replied to your review`,
      body: text.slice(0, 100),
      linkUrl: `/provider/${review.reviewee}`
    }).catch(() => {});

    const populated = await Review.findById(review._id)
      .populate('reviewer', SAFE_REVIEWER_FIELDS)
      .lean();

    return res.json({ review: populated });
  } catch (err) {
    console.error('POST /api/reviews/:id/reply error:', err);
    return res.status(400).json({ error: 'Could not save reply' });
  }
});

module.exports = router;
