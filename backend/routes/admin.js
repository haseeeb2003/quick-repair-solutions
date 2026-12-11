const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Conversation = require('../models/Conversation');
const Review = require('../models/Review');
const Report = require('../models/Report');
const ContactTicket = require('../models/ContactTicket');
const { HARD_LABOR_TRADES } = require('../config/tradesAndLocations');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { recalculateProviderCredibility } = require('../utils/credibilityEngine');
const { createAndEmitNotification } = require('../realtime/socketHub');

const router = express.Router();

// Protect every /api/admin endpoint strictly with JWT + admin role check
router.use(requireAuth, requireAdmin);

const SAFE_ADMIN_USER_FIELDS =
  'fullName avatarUrl role primaryTrade profession city area isAvailableNow accountStatus verification credibility createdAt lastSeenAt';

// GET /api/admin/overview — Live platform KPIs & Recharts series
router.get('/overview', async (_req, res) => {
  try {
    const [
      totalHomeowners,
      totalProviders,
      verifiedProviders,
      pendingVerifications,
      totalServices,
      totalBookings,
      completedBookings,
      activeBookings,
      totalConversations,
      totalReviews,
      openReports,
      openSupportTickets,
      ratingAgg,
      providersByTradeAgg,
      bookingsByTradeAgg,
      bookingsByStatusAgg,
      providersByCityAgg
    ] = await Promise.all([
      User.countDocuments({ role: { $in: ['client', 'user'] } }),
      User.countDocuments({ role: { $in: ['laborer', 'serviceProvider'] } }),
      User.countDocuments({
        role: { $in: ['laborer', 'serviceProvider'] },
        'verification.isIdentityVerified': true
      }),
      User.countDocuments({
        role: { $in: ['laborer', 'serviceProvider'] },
        'verification.status': 'pending'
      }),
      Service.countDocuments({ isActive: true }),
      Booking.countDocuments({}),
      Booking.countDocuments({ status: 'completed' }),
      Booking.countDocuments({
        status: { $in: ['requested', 'accepted', 'en_route', 'in_progress', 'work_done'] }
      }),
      Conversation.countDocuments({}),
      Review.countDocuments({}),
      Report.countDocuments({ status: 'open' }),
      ContactTicket.countDocuments({ status: 'open' }),
      Review.aggregate([{ $group: { _id: null, avg: { $avg: '$overallRating' } } }]),
      User.aggregate([
        { $match: { role: { $in: ['laborer', 'serviceProvider'] } } },
        { $group: { _id: '$primaryTrade', count: { $sum: 1 } } }
      ]),
      Booking.aggregate([
        { $group: { _id: '$tradeCategory', count: { $sum: 1 } } }
      ]),
      Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      User.aggregate([
        { $match: { role: { $in: ['laborer', 'serviceProvider'] } } },
        { $group: { _id: '$city', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    const provTradeMap = new Map(providersByTradeAgg.map((r) => [r._id, r.count]));
    const bookTradeMap = new Map(bookingsByTradeAgg.map((r) => [r._id, r.count]));

    const categoryAnalytics = HARD_LABOR_TRADES.map((tr) => ({
      id: tr.id,
      name: tr.nameEn.split(' ')[0].replace(',', ''),
      fullName: tr.nameEn,
      providers: provTradeMap.get(tr.id) || 0,
      bookings: bookTradeMap.get(tr.id) || 0
    }));

    const statusAnalytics = bookingsByStatusAgg.map((s) => ({
      status: s._id,
      count: s.count
    }));

    const cityAnalytics = providersByCityAgg.map((c) => ({
      city: c._id || 'Other',
      providers: c.count
    }));

    const avgPlatformRating = ratingAgg[0]?.avg
      ? Math.round(ratingAgg[0].avg * 100) / 100
      : 4.84;

    return res.json({
      kpis: {
        totalHomeowners,
        totalProviders,
        verifiedProviders,
        pendingVerifications,
        totalServices,
        totalBookings,
        completedBookings,
        activeBookings,
        totalConversations,
        totalReviews,
        openReports,
        openSupportTickets,
        avgPlatformRating
      },
      charts: {
        categoryAnalytics,
        statusAnalytics,
        cityAnalytics
      },
      platformPolicy: {
        commissionEnabled: process.env.PLATFORM_COMMISSION_ENABLED === 'true',
        commissionRatePercent: 0,
        paymentMode: 'Direct On-Site Settlement (Rs. 0 Platform Fee)',
        phonePrivacyMode: 'Strict Masking — 100% In-Platform Communication'
      }
    });
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    return res.status(500).json({ error: 'Failed to load admin overview' });
  }
});

// GET /api/admin/verifications — Service Provider verification queue
router.get('/verifications', async (req, res) => {
  try {
    const statusFilter = req.query.status;
    const match = {
      role: { $in: ['laborer', 'serviceProvider'] }
    };
    if (statusFilter && statusFilter !== 'all') {
      match['verification.status'] = statusFilter;
    } else {
      match['verification.status'] = { $in: ['pending', 'verified', 'rejected'] };
    }

    const list = await User.find(match)
      .select(SAFE_ADMIN_USER_FIELDS)
      .sort({ updatedAt: -1 })
      .limit(80)
      .lean();

    // Put 'pending' at the very top
    list.sort((a, b) => {
      const aPend = a.verification?.status === 'pending' ? 0 : 1;
      const bPend = b.verification?.status === 'pending' ? 0 : 1;
      return aPend - bPend;
    });

    return res.json({ count: list.length, verifications: list });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load verification queue' });
  }
});

// PATCH /api/admin/verifications/:userId — 1-click Approve or Reject Identity/Trade Badge
router.patch('/verifications/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { action, badgeLabel } = req.body;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(404).json({ error: 'Provider not found' });
    }
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Action must be approve or reject' });
    }

    const provider = await User.findById(userId);
    if (!provider) return res.status(404).json({ error: 'Provider not found' });

    if (action === 'approve') {
      provider.verification.isIdentityVerified = true;
      provider.verification.status = 'verified';
      provider.verification.badgeLabel = badgeLabel || 'CNIC & Trade Verified';
    } else {
      provider.verification.isIdentityVerified = false;
      provider.verification.status = 'rejected';
      provider.verification.badgeLabel = badgeLabel || 'Clearer credential photo requested';
    }

    await provider.save();
    await recalculateProviderCredibility(provider._id);

    await createAndEmitNotification({
      recipientId: provider._id,
      actorId: req.user._id,
      type: 'verification_update',
      title:
        action === 'approve'
          ? 'Identity & Trade Verification Approved!'
          : 'Verification Update: Please resubmit a clearer photo',
      body:
        action === 'approve'
          ? 'Your Verified checkmark and +10% credibility boost are now live on your profile.'
          : provider.verification.badgeLabel,
      linkUrl: '/dashboard'
    }).catch(() => {});

    const updated = await User.findById(provider._id).select(SAFE_ADMIN_USER_FIELDS).lean();
    return res.json({ provider: updated });
  } catch (err) {
    console.error('PATCH /api/admin/verifications/:userId error:', err);
    return res.status(400).json({ error: 'Could not update verification status' });
  }
});

// GET /api/admin/users — Directory of Homeowners & Service Providers (phone masked!)
router.get('/users', async (req, res) => {
  try {
    const { role, status, q } = req.query;
    const match = {};
    if (role && role !== 'all') {
      match.role =
        role === 'provider'
          ? { $in: ['laborer', 'serviceProvider'] }
          : role === 'client'
            ? { $in: ['client', 'user'] }
            : role;
    }
    if (status && status !== 'all') {
      match.accountStatus = status;
    }
    if (q && String(q).trim()) {
      const rx = new RegExp(String(q).trim(), 'i');
      match.$or = [{ fullName: rx }, { profession: rx }, { city: rx }, { area: rx }];
    }

    const users = await User.find(match)
      .select(SAFE_ADMIN_USER_FIELDS)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({ count: users.length, users });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load users directory' });
  }
});

// PATCH /api/admin/users/:id/status — Warn, Suspend, or Reactivate an account
router.patch('/users/:id/status', async (req, res) => {
  try {
    const { accountStatus, reason = '' } = req.body;
    if (!['active', 'warning', 'suspended'].includes(accountStatus)) {
      return res.status(400).json({ error: 'Invalid accountStatus' });
    }
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (target.normalizedRole() === 'admin') {
      return res.status(400).json({ error: 'Cannot suspend an administrator account' });
    }

    target.accountStatus = accountStatus;
    await target.save();

    if (target.normalizedRole() === 'laborer') {
      await recalculateProviderCredibility(target._id);
    }

    await createAndEmitNotification({
      recipientId: target._id,
      actorId: req.user._id,
      type: 'account_notice',
      title: `Account status updated: ${accountStatus.toUpperCase()}`,
      body: reason || 'Updated by QuickRepair Trust & Safety Operations.',
      linkUrl: '/dashboard'
    }).catch(() => {});

    const updated = await User.findById(target._id).select(SAFE_ADMIN_USER_FIELDS).lean();
    return res.json({ user: updated });
  } catch (_err) {
    return res.status(400).json({ error: 'Could not update user account status' });
  }
});

// GET /api/admin/reports — Trust, No-Show & Quality Reports
router.get('/reports', async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    const reports = await Report.find(filter)
      .populate('reporter', 'fullName avatarUrl role city area')
      .populate('reportedUser', 'fullName avatarUrl role profession city area accountStatus credibility')
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();

    return res.json({ count: reports.length, reports });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load trust reports' });
  }
});

// PATCH /api/admin/reports/:id — Resolve a Trust Report
router.patch('/reports/:id', async (req, res) => {
  try {
    const { status, adminNotes = '' } = req.body;
    if (!['resolved_warning', 'resolved_suspended', 'dismissed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid report resolution status' });
    }

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });

    report.status = status;
    report.adminNotes = String(adminNotes).trim();
    report.resolvedAt = new Date();
    await report.save();

    const reportedUser = await User.findById(report.reportedUser);
    if (reportedUser && reportedUser.normalizedRole() !== 'admin') {
      if (status === 'resolved_warning') {
        reportedUser.accountStatus = 'warning';
        await reportedUser.save();
      } else if (status === 'resolved_suspended') {
        reportedUser.accountStatus = 'suspended';
        await reportedUser.save();
      }
      if (reportedUser.normalizedRole() === 'laborer') {
        await recalculateProviderCredibility(reportedUser._id);
      }
    }

    await createAndEmitNotification({
      recipientId: report.reporter,
      actorId: req.user._id,
      type: 'account_notice',
      title: `Trust report ${report.bookingCode ? `(#${report.bookingCode}) ` : ''}resolved`,
      body: adminNotes || `Resolution: ${status.replace('resolved_', '')}`,
      linkUrl: '/dashboard'
    }).catch(() => {});

    const populated = await Report.findById(report._id)
      .populate('reporter', 'fullName avatarUrl role city area')
      .populate('reportedUser', 'fullName avatarUrl role profession city area accountStatus credibility')
      .lean();

    return res.json({ report: populated });
  } catch (_err) {
    return res.status(400).json({ error: 'Could not resolve report' });
  }
});

// GET /api/admin/contacts & PATCH /api/admin/contacts/:id — Support Tickets
router.get('/contacts', async (_req, res) => {
  try {
    const tickets = await ContactTicket.find({}).sort({ createdAt: -1 }).limit(80).lean();
    return res.json({ count: tickets.length, tickets });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load support inquiries' });
  }
});

router.patch('/contacts/:id', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['open', 'in_review', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid ticket status' });
    }
    const updated = await ContactTicket.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    ).lean();
    if (!updated) return res.status(404).json({ error: 'Support ticket not found' });
    return res.json({ ticket: updated });
  } catch (_err) {
    return res.status(400).json({ error: 'Could not update support ticket' });
  }
});

module.exports = router;
