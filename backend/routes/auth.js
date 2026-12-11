const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Service = require('../models/Service');
const { HARD_LABOR_TRADES, PAKISTAN_LOCATIONS } = require('../config/tradesAndLocations');
const { normalizePhone, serializeUser, requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.normalizedRole() },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function resolveCoordinates(inputCoords, city, area) {
  if (Array.isArray(inputCoords) && inputCoords.length === 2) {
    const lng = Number(inputCoords[0]);
    const lat = Number(inputCoords[1]);
    if (!Number.isNaN(lng) && !Number.isNaN(lat)) return [lng, lat];
  }
  if (inputCoords && typeof inputCoords === 'object') {
    const lng = Number(inputCoords.lng ?? inputCoords.longitude);
    const lat = Number(inputCoords.lat ?? inputCoords.latitude);
    if (!Number.isNaN(lng) && !Number.isNaN(lat)) return [lng, lat];
  }
  const cityEntry =
    PAKISTAN_LOCATIONS.find((c) => c.city.toLowerCase() === String(city || '').toLowerCase()) ||
    PAKISTAN_LOCATIONS[0];
  if (area) {
    const areaEntry = cityEntry.areas.find(
      (a) => a.name.toLowerCase() === String(area).toLowerCase()
    );
    if (areaEntry) return areaEntry.coords;
  }
  return cityEntry.center;
}

async function findUserByIdentifier(rawIdentifier) {
  if (!rawIdentifier) return null;
  const trimmed = String(rawIdentifier).trim();
  if (trimmed.includes('@')) {
    return User.findOne({ email: trimmed.toLowerCase() });
  }
  const normalized = normalizePhone(trimmed);
  return User.findOne({
    $or: [{ phoneNumber: normalized }, { phoneNumber: trimmed }]
  });
}

// POST /api/auth/signup — Supports Client signup & 3-Step Visual Laborer onboarding
router.post('/signup', async (req, res) => {
  try {
    const {
      fullName,
      phoneNumber,
      email,
      password,
      role = 'client',
      preferredLanguage = 'en',
      primaryTrade,
      profession,
      skills,
      bio,
      bioUr,
      voiceBioUrl,
      experienceYears,
      startingVisitFeePkr,
      serviceRadiusKm,
      city = 'Karachi',
      area = 'Gulshan-e-Iqbal',
      addressLine = '',
      coordinates
    } = req.body;

    if (!fullName || !phoneNumber || !password) {
      return res.status(400).json({
        error: 'Full name, mobile number, and password/PIN are required'
      });
    }
    if (String(password).length < 4) {
      return res.status(400).json({
        error: 'Password or PIN must be at least 4 characters'
      });
    }

    const normalizedPhone = normalizePhone(phoneNumber);
    if (normalizedPhone.length < 10) {
      return res.status(400).json({
        error: 'Please enter a valid Pakistani mobile number (e.g. 03001234567)'
      });
    }

    const mappedRole =
      role === 'serviceProvider' || role === 'provider' || role === 'laborer'
        ? 'laborer'
        : 'client';

    if (mappedRole === 'laborer' && !primaryTrade && !profession) {
      return res.status(400).json({
        error: 'Please choose your skilled trade category'
      });
    }

    const existingPhone = await User.findOne({ phoneNumber: normalizedPhone });
    if (existingPhone) {
      return res.status(400).json({
        error: 'An account with this mobile number already exists. Please log in.'
      });
    }

    const cleanEmail = email && String(email).trim() ? String(email).trim().toLowerCase() : undefined;
    if (cleanEmail) {
      const existingEmail = await User.findOne({ email: cleanEmail });
      if (existingEmail) {
        return res.status(400).json({
          error: 'An account with this email already exists. Please log in.'
        });
      }
    }

    const tradeMeta = HARD_LABOR_TRADES.find((t) => t.id === primaryTrade);
    const parsedSkills = Array.isArray(skills)
      ? skills.filter(Boolean)
      : typeof skills === 'string' && skills.trim()
        ? skills.split(',').map((s) => s.trim()).filter(Boolean)
        : tradeMeta
          ? tradeMeta.commonSkills.slice(0, 3)
          : [];

    const coords = resolveCoordinates(coordinates, city, area);
    const hashedPassword = await bcrypt.hash(String(password), 10);

    const user = new User({
      fullName: String(fullName).trim(),
      phoneNumber: normalizedPhone,
      ...(cleanEmail ? { email: cleanEmail } : {}),
      password: hashedPassword,
      role: mappedRole,
      preferredLanguage: preferredLanguage === 'ur' ? 'ur' : 'en',
      city,
      area,
      addressLine,
      location: { type: 'Point', coordinates: coords },
      ...(mappedRole === 'laborer' && {
        primaryTrade: tradeMeta ? tradeMeta.id : primaryTrade || 'electrical',
        profession:
          profession ||
          (tradeMeta ? `${tradeMeta.nameEn} Specialist` : 'Home Repair Service Provider'),
        skills: parsedSkills,
        bio:
          bio ||
          `Experienced ${tradeMeta ? tradeMeta.nameEn.toLowerCase() : 'repair'} service provider serving ${area}, ${city}. Direct on-site inspection and reliable workmanship.`,
        bioUr: bioUr || '',
        voiceBioUrl: voiceBioUrl || '',
        experienceYears: Number(experienceYears) || 3,
        startingVisitFeePkr:
          Number(startingVisitFeePkr) || (tradeMeta ? tradeMeta.defaultVisitFeePkr : 500),
        serviceRadiusKm: Number(serviceRadiusKm) || 12,
        isAvailableNow: true,
        credibility: {
          score: 74,
          tier: 'New Provider',
          averageRating: 0,
          totalReviews: 0,
          completedJobs: 0,
          repeatClients: 0,
          onTimeRate: 100,
          responseRate: 100,
          avgResponseMinutes: 10,
          subRatings: { skillQuality: 0, punctuality: 0, behavior: 0, fairPricing: 0 }
        }
      })
    });

    await user.save();

    // Auto-create an initial Service listing for newly registered laborers so they immediately appear in service searches too
    if (mappedRole === 'laborer') {
      const tMeta = tradeMeta || HARD_LABOR_TRADES[0];
      const baseVisit = user.startingVisitFeePkr || 500;
      await Service.create({
        laborer: user._id,
        title: `${user.profession} in ${area}, ${city}`,
        titleUr: `${area} میں ماہر ${tMeta.nameUr}`,
        category: user.primaryTrade,
        subSkills: parsedSkills.slice(0, 5),
        description: user.bio,
        voiceDescriptionUrl: user.voiceBioUrl || '',
        startingPricePkr: baseVisit,
        packages: [
          {
            tierKey: 'visit_diagnosis',
            tierName: 'Visit & Fault Diagnosis',
            tierNameUr: 'معائنہ اور فالٹ چیکنگ',
            description: 'Doorstep arrival, fault inspection, and honest labor quote on-site.',
            estimatedPricePkr: baseVisit,
            estimatedDuration: '30 - 60 mins',
            includedItems: ['Doorstep Visit', 'Complete Fault Check', 'Minor Adjustment']
          },
          {
            tierKey: 'standard_repair',
            tierName: 'Standard Repair Job',
            tierNameUr: 'معمول کی مرمت',
            description: `Complete standard ${tMeta.nameEn.toLowerCase()} repair using professional tools.`,
            estimatedPricePkr: baseVisit * 3,
            estimatedDuration: '1 - 3 hours',
            includedItems: ['Full Fault Repair', 'Safety Testing', '7-Day Workmanship Check']
          },
          {
            tierKey: 'complete_overhaul',
            tierName: 'Full Installation / Major Work',
            tierNameUr: 'مکمل انسٹالیشن اور بڑا کام',
            description: `Full-day ${tMeta.nameEn.toLowerCase()} installation or major renovation work.`,
            estimatedPricePkr: baseVisit * 7,
            estimatedDuration: '4 - 8 hours',
            includedItems: ['Complete Fitting & Setup', 'Heavy Duty Testing', 'Clean Handover']
          }
        ],
        galleryUrls: [tMeta.image],
        emergencySameDay: true,
        city,
        area,
        coveredAreas: [area],
        location: { type: 'Point', coordinates: coords }
      });
    }

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: serializeUser(user)
    });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(400).json({ error: err.message || 'Registration failed' });
  }
});

// POST /api/auth/login — Accepts Phone Number OR Email
router.post('/login', async (req, res) => {
  try {
    const rawIdentifier = req.body.identifier || req.body.phoneNumber || req.body.email;
    const { password } = req.body;

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        error: 'Please enter your mobile number (or email) and password'
      });
    }

    const user = await findUserByIdentifier(rawIdentifier);
    if (!user) {
      return res.status(401).json({ error: 'Invalid mobile number/email or password' });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid mobile number/email or password' });
    }

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended by administration' });
    }

    user.lastSeenAt = new Date();
    await user.save();

    const token = signToken(user);
    return res.json({
      token,
      user: serializeUser(user)
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Authentication failed' });
  }
});

// GET /api/auth/me & /api/auth/verify
router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: serializeUser(req.user) });
});

router.get('/verify', requireAuth, async (req, res) => {
  return res.json({ user: serializeUser(req.user) });
});

// PATCH /api/auth/me — Update profile, availability, GPS coordinates, voice bio, portfolio
router.patch('/me', requireAuth, async (req, res) => {
  try {
    const user = req.user;
    const updatable = [
      'fullName',
      'avatarUrl',
      'preferredLanguage',
      'primaryTrade',
      'profession',
      'bio',
      'bioUr',
      'voiceBioUrl',
      'experienceYears',
      'startingVisitFeePkr',
      'isAvailableNow',
      'workingHours',
      'serviceRadiusKm',
      'city',
      'area',
      'addressLine',
      'portfolioPhotos'
    ];

    for (const field of updatable) {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    }

    if (req.body.skills !== undefined) {
      user.skills = Array.isArray(req.body.skills)
        ? req.body.skills.filter(Boolean)
        : String(req.body.skills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    if (req.body.email !== undefined && req.body.email.trim()) {
      user.email = req.body.email.trim().toLowerCase();
    }

    let coordsUpdated = false;
    if (req.body.coordinates || req.body.city || req.body.area) {
      const nextCoords = resolveCoordinates(
        req.body.coordinates || user.location?.coordinates,
        user.city,
        user.area
      );
      user.location = { type: 'Point', coordinates: nextCoords };
      coordsUpdated = true;
    }

    user.lastSeenAt = new Date();
    await user.save();

    if (coordsUpdated && user.normalizedRole() === 'laborer') {
      await Service.updateMany(
        { laborer: user._id },
        {
          $set: {
            city: user.city,
            area: user.area,
            location: user.location
          }
        }
      );
    }

    return res.json({ user: serializeUser(user) });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(400).json({ error: err.message || 'Could not update profile' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier) {
      return res.status(400).json({ error: 'Enter your registered mobile number or email' });
    }
    const user = await findUserByIdentifier(identifier);
    if (!user) {
      return res.status(404).json({ error: 'No account found with that mobile number or email' });
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    user.resetOtpCode = otp;
    user.resetOtpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const payload = {
      message: '6-digit recovery code generated (valid for 15 minutes).'
    };
    if (!process.env.BREVO_API_KEY) {
      payload.devResetCode = otp;
    }
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ error: 'Could not generate recovery code' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { identifier, code, newPassword } = req.body;
    if (!identifier || !code || !newPassword) {
      return res.status(400).json({ error: 'Identifier, 6-digit code, and new password are required' });
    }
    if (String(newPassword).length < 4) {
      return res.status(400).json({ error: 'New password/PIN must be at least 4 characters' });
    }
    const user = await findUserByIdentifier(identifier);
    if (
      !user ||
      !user.resetOtpCode ||
      user.resetOtpCode !== String(code).trim() ||
      !user.resetOtpExpiresAt ||
      user.resetOtpExpiresAt < new Date()
    ) {
      return res.status(400).json({ error: 'Invalid or expired 6-digit recovery code' });
    }

    user.password = await bcrypt.hash(String(newPassword), 10);
    user.resetOtpCode = null;
    user.resetOtpExpiresAt = null;
    await user.save();

    const token = signToken(user);
    return res.json({
      message: 'Password updated successfully',
      token,
      user: serializeUser(user)
    });
  } catch (err) {
    return res.status(500).json({ error: 'Could not reset password' });
  }
});

module.exports = router;
