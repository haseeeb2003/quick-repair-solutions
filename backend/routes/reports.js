const express = require('express');
const mongoose = require('mongoose');
const Report = require('../models/Report');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

const SAFE_REPORT_USER_FIELDS = 'fullName avatarUrl role profession primaryTrade city area';

// POST /api/reports — Submit a Trust, Safety, or No-Show report
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      reportedUserId,
      bookingId,
      reason = 'other',
      description = ''
    } = req.body;

    if (!String(description).trim()) {
      return res.status(400).json({ error: 'Please describe the issue briefly' });
    }

    let targetId = reportedUserId;
    let bookingDoc = null;

    if (bookingId && mongoose.Types.ObjectId.isValid(bookingId)) {
      bookingDoc = await Booking.findById(bookingId);
      if (bookingDoc && !targetId) {
        targetId =
          String(bookingDoc.client) === String(req.user._id)
            ? String(bookingDoc.provider)
            : String(bookingDoc.client);
      }
    }

    if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ error: 'Valid reportedUserId or bookingId is required' });
    }

    if (String(targetId) === String(req.user._id)) {
      return res.status(400).json({ error: 'You cannot file a report against yourself' });
    }

    const exists = await User.exists({ _id: targetId });
    if (!exists) {
      return res.status(404).json({ error: 'Reported account not found' });
    }

    const created = await Report.create({
      reporter: req.user._id,
      reportedUser: targetId,
      booking: bookingDoc ? bookingDoc._id : null,
      bookingCode: bookingDoc ? bookingDoc.bookingCode : '',
      reason,
      description: String(description).trim().slice(0, 1000),
      status: 'open'
    });

    const populated = await Report.findById(created._id)
      .populate('reportedUser', SAFE_REPORT_USER_FIELDS)
      .lean();

    return res.status(201).json({
      report: populated,
      message: 'Report logged with QuickRepair Trust & Operations.'
    });
  } catch (err) {
    console.error('POST /api/reports error:', err);
    return res.status(400).json({ error: err.message || 'Could not submit report' });
  }
});

// GET /api/reports/my — Reports filed by current user
router.get('/my', requireAuth, async (req, res) => {
  try {
    const reports = await Report.find({ reporter: req.user._id })
      .populate('reportedUser', SAFE_REPORT_USER_FIELDS)
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return res.json({ count: reports.length, reports });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load submitted reports' });
  }
});

module.exports = router;
