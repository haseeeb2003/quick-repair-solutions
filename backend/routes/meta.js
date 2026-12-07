const express = require('express');
const mongoose = require('mongoose');
const ContactTicket = require('../models/ContactTicket');
const { HARD_LABOR_TRADES, PAKISTAN_LOCATIONS } = require('../config/tradesAndLocations');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/meta/catalog & /api/locations
router.get('/catalog', (_req, res) => {
  return res.json({
    trades: HARD_LABOR_TRADES,
    locations: PAKISTAN_LOCATIONS,
    platformConfig: {
      commissionEnabled: process.env.PLATFORM_COMMISSION_ENABLED === 'true',
      paymentMode: 'direct_settlement_only',
      platformFeePkr: 0
    }
  });
});

router.get('/locations', (_req, res) => {
  return res.json({ locations: PAKISTAN_LOCATIONS });
});

// GET /api/saved
router.get('/saved', requireAuth, async (req, res) => {
  try {
    await req.user.populate([
      {
        path: 'savedLaborers',
        select:
          'fullName avatarUrl primaryTrade profession skills city area isAvailableNow startingVisitFeePkr credibility verification location voiceBioUrl'
      },
      {
        path: 'savedServices',
        populate: {
          path: 'laborer',
          select:
            'fullName avatarUrl primaryTrade profession city area isAvailableNow credibility verification'
        }
      }
    ]);
    return res.json({
      savedLaborers: req.user.savedLaborers || [],
      savedServices: req.user.savedServices || []
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load saved items' });
  }
});

// POST /api/saved/toggle
router.post('/saved/toggle', requireAuth, async (req, res) => {
  try {
    const { targetType, targetId } = req.body;
    if (!['laborer', 'service'].includes(targetType) || !mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ error: 'Valid targetType and targetId are required' });
    }

    const field = targetType === 'laborer' ? 'savedLaborers' : 'savedServices';
    const current = (req.user[field] || []).map((id) => String(id));
    const exists = current.includes(String(targetId));

    if (exists) {
      req.user[field] = req.user[field].filter((id) => String(id) !== String(targetId));
    } else {
      req.user[field].push(targetId);
    }

    await req.user.save();
    return res.json({
      saved: !exists,
      savedLaborerIds: (req.user.savedLaborers || []).map(String),
      savedServiceIds: (req.user.savedServices || []).map(String)
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update saved items' });
  }
});

// POST /api/contact
router.post('/contact', async (req, res) => {
  try {
    const { name, phoneOrEmail, roleType = 'general', category = 'General Help', subject, message } =
      req.body;
    if (!name || !phoneOrEmail || !subject || !message) {
      return res.status(400).json({ error: 'Please fill in your name, contact, subject, and message' });
    }
    const ticket = await ContactTicket.create({
      name: String(name).trim(),
      phoneOrEmail: String(phoneOrEmail).trim(),
      roleType,
      category,
      subject: String(subject).trim(),
      message: String(message).trim()
    });
    return res.status(201).json({
      ticketId: ticket._id,
      message: 'Thank you! Your message has been received by the QRS Support Team.'
    });
  } catch (err) {
    return res.status(400).json({ error: 'Could not submit inquiry' });
  }
});

module.exports = router;
