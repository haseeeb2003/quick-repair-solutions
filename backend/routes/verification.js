const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { buildProviderGrowthCoach } = require('../utils/credibilityEngine');

const router = express.Router();

// GET /api/verification/coach — Bilingual Skill-Growth Coach & verification status for current provider
router.get('/coach', requireAuth, async (req, res) => {
  try {
    const coach = buildProviderGrowthCoach(req.user);
    return res.json({
      coach,
      verification: req.user.verification,
      credibility: req.user.credibility,
      portfolioPhotos: req.user.portfolioPhotos || []
    });
  } catch (err) {
    console.error('GET /api/verification/coach error:', err);
    return res.status(500).json({ error: 'Failed to load credibility growth insights' });
  }
});

// POST /api/verification/submit — Service Provider submits CNIC / Workshop / Trade credentials
router.post('/submit', requireAuth, async (req, res) => {
  try {
    if (req.user.normalizedRole() !== 'laborer' && req.user.normalizedRole() !== 'admin') {
      return res.status(403).json({
        error: 'Only service provider accounts can submit trade verification documents'
      });
    }

    const { documentUrls = [], note = '' } = req.body;
    const cleanDocs = Array.isArray(documentUrls)
      ? documentUrls.map((u) => String(u).trim()).filter(Boolean)
      : [];

    if (cleanDocs.length === 0) {
      return res.status(400).json({
        error: 'Please upload at least one CNIC, workshop, or trade certificate photo'
      });
    }

    req.user.verification = {
      isPhoneVerified: true,
      isIdentityVerified: Boolean(req.user.verification?.isIdentityVerified),
      status: req.user.verification?.isIdentityVerified ? 'verified' : 'pending',
      documentUrls: cleanDocs.slice(0, 4),
      badgeLabel: note
        ? String(note).trim().slice(0, 100)
        : 'CNIC & Trade Credentials Submitted'
    };

    await req.user.save();

    return res.status(200).json({
      verification: req.user.verification,
      message: 'Verification documents submitted for review by QuickRepair Operations.'
    });
  } catch (err) {
    console.error('POST /api/verification/submit error:', err);
    return res.status(400).json({ error: err.message || 'Could not submit verification' });
  }
});

module.exports = router;
