const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Service = require('../models/Service');
const Conversation = require('../models/Conversation');
const { requireAuth } = require('../middleware/authMiddleware');
const { createAndEmitNotification, emitToUsers } = require('../realtime/socketHub');
const { recalculateProviderCredibility } = require('../utils/credibilityEngine');

const router = express.Router();

// Strictly exclude phoneNumber so direct numbers are NEVER exposed
const SAFE_USER_FIELDS =
  'fullName avatarUrl primaryTrade profession city area isAvailableNow credibility verification location';

function makeBookingCode() {
  return `QR-${Math.floor(1000 + Math.random() * 9000)}`;
}

// GET /api/bookings/busy-slots/:providerId?date=YYYY-MM-DD
router.get('/busy-slots/:providerId', async (req, res) => {
  try {
    const { providerId } = req.params;
    const { date } = req.query;
    if (!mongoose.Types.ObjectId.isValid(providerId) || !date) {
      return res.json({ busySlots: [] });
    }
    const existing = await Booking.find({
      provider: providerId,
      scheduledDate: String(date),
      status: { $in: ['accepted', 'en_route', 'in_progress'] }
    })
      .select('timeSlot')
      .lean();

    return res.json({
      busySlots: existing.map((b) => b.timeSlot)
    });
  } catch (_err) {
    return res.json({ busySlots: [] });
  }
});

// POST /api/bookings — Simple, fast booking creation
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      providerId,
      serviceId,
      packageName = 'Inspection & Diagnosis',
      estimatedRatePkr,
      urgency = 'scheduled',
      scheduledDate,
      timeSlot = 'Morning (9 AM – 12 PM)',
      city,
      area,
      addressLine,
      landmark = '',
      coordinates,
      problemNote = '',
      problemVoiceUrl = ''
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(providerId)) {
      return res.status(400).json({ error: 'Please select a valid service provider' });
    }
    if (!addressLine || !String(addressLine).trim()) {
      return res.status(400).json({ error: 'Please enter your house or street address' });
    }

    const provider = await User.findById(providerId);
    if (!provider || !['laborer', 'serviceProvider'].includes(provider.role)) {
      return res.status(404).json({ error: 'Service provider not found' });
    }

    if (String(provider._id) === String(req.user._id)) {
      return res.status(400).json({ error: 'You cannot book your own profile' });
    }

    const dateStr =
      scheduledDate || new Date().toISOString().split('T')[0];
    const finalSlot =
      urgency === 'urgent_today' ? 'Urgent · ASAP Today' : timeSlot;

    // Prevent double-booking an already confirmed fixed time window
    if (urgency !== 'urgent_today') {
      const conflict = await Booking.findOne({
        provider: provider._id,
        scheduledDate: dateStr,
        timeSlot: finalSlot,
        status: { $in: ['accepted', 'en_route', 'in_progress'] }
      });
      if (conflict) {
        return res.status(409).json({
          error: 'This time window is already reserved. Please pick another time slot.'
        });
      }
    }

    let serviceDoc = null;
    if (serviceId && mongoose.Types.ObjectId.isValid(serviceId)) {
      serviceDoc = await Service.findById(serviceId);
    }

    const coords =
      Array.isArray(coordinates) && coordinates.length === 2
        ? [Number(coordinates[0]), Number(coordinates[1])]
        : req.user.location?.coordinates || [67.0924, 24.9207];

    let bookingCode = makeBookingCode();
    while (await Booking.exists({ bookingCode })) {
      bookingCode = makeBookingCode();
    }

    const booking = await Booking.create({
      bookingCode,
      client: req.user._id,
      provider: provider._id,
      service: serviceDoc ? serviceDoc._id : null,
      serviceTitle:
        serviceDoc?.title || `${provider.profession || 'Home Repair Service'}`,
      tradeCategory: provider.primaryTrade || 'electrical',
      packageName,
      estimatedRatePkr:
        Number(estimatedRatePkr) || provider.startingVisitFeePkr || 500,
      urgency,
      scheduledDate: dateStr,
      timeSlot: finalSlot,
      city: city || req.user.city || provider.city,
      area: area || req.user.area || provider.area,
      addressLine: String(addressLine).trim(),
      landmark: String(landmark).trim(),
      clientLocation: { type: 'Point', coordinates: coords },
      problemNote: String(problemNote).trim(),
      problemVoiceUrl,
      status: 'requested',
      timeline: [
        {
          status: 'requested',
          label: 'Booking requested by homeowner',
          actorRole: 'client'
        }
      ]
    });

    const populated = await Booking.findById(booking._id)
      .populate('client', SAFE_USER_FIELDS)
      .populate('provider', SAFE_USER_FIELDS)
      .lean();

    // Link existing conversation to this latest booking & notify Service Provider in real time
    await Conversation.updateOne(
      { participants: { $all: [req.user._id, provider._id], $size: 2 } },
      { $set: { linkedBooking: booking._id } }
    ).catch(() => {});

    await createAndEmitNotification({
      recipientId: provider._id,
      actorId: req.user._id,
      type: 'booking_request',
      title: `New booking #${booking.bookingCode} from ${req.user.fullName}`,
      body: `${packageName} · ${booking.area} (${finalSlot})`,
      linkUrl: `/dashboard?highlight=${booking._id}`
    }).catch(() => {});

    return res.status(201).json({ booking: populated });
  } catch (err) {
    console.error('POST /api/bookings error:', err);
    return res.status(400).json({ error: err.message || 'Could not create booking' });
  }
});

// GET /api/bookings — List bookings for current Homeowner, Service Provider, or Admin
router.get('/', requireAuth, async (req, res) => {
  try {
    const role = req.user.normalizedRole();
    const filter = {};

    if (role === 'laborer') {
      filter.provider = req.user._id;
    } else if (role === 'client') {
      filter.client = req.user._id;
    }

    if (req.query.status && req.query.status !== 'all') {
      if (req.query.status === 'active') {
        filter.status = { $in: ['accepted', 'en_route', 'in_progress', 'work_done'] };
      } else if (req.query.status === 'pending') {
        filter.status = 'requested';
      } else if (req.query.status === 'completed') {
        filter.status = 'completed';
      } else if (req.query.status === 'cancelled') {
        filter.status = { $in: ['cancelled', 'declined'] };
      } else {
        filter.status = req.query.status;
      }
    }

    const bookings = await Booking.find(filter)
      .populate('client', SAFE_USER_FIELDS)
      .populate('provider', SAFE_USER_FIELDS)
      .sort({ createdAt: -1 })
      .limit(60)
      .lean();

    return res.json({ count: bookings.length, bookings });
  } catch (err) {
    console.error('GET /api/bookings error:', err);
    return res.status(500).json({ error: 'Failed to load bookings' });
  }
});

// GET /api/bookings/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    const booking = await Booking.findById(req.params.id)
      .populate('client', SAFE_USER_FIELDS)
      .populate('provider', SAFE_USER_FIELDS)
      .lean();

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const uid = String(req.user._id);
    if (
      String(booking.client?._id) !== uid &&
      String(booking.provider?._id) !== uid &&
      req.user.normalizedRole() !== 'admin'
    ) {
      return res.status(403).json({ error: 'Not authorized to view this booking' });
    }

    return res.json({ booking });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to load booking details' });
  }
});

// PATCH /api/bookings/:id/status — Clean role-safe transitions
router.patch('/:id/status', requireAuth, async (req, res) => {
  try {
    const { action, etaMinutes, cancelReason, scheduledDate, timeSlot } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const uid = String(req.user._id);
    const isClient = String(booking.client) === uid;
    const isProvider = String(booking.provider) === uid;
    const isAdmin = req.user.normalizedRole() === 'admin';

    if (!isClient && !isProvider && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to update this booking' });
    }

    let nextStatus = booking.status;
    let label = '';

    if (action === 'accept' && (isProvider || isAdmin)) {
      if (booking.urgency !== 'urgent_today') {
        const conflict = await Booking.findOne({
          _id: { $ne: booking._id },
          provider: booking.provider,
          scheduledDate: booking.scheduledDate,
          timeSlot: booking.timeSlot,
          status: { $in: ['accepted', 'en_route', 'in_progress'] }
        });
        if (conflict) {
          return res.status(409).json({
            error: 'Another booking is already confirmed for this date and time window.'
          });
        }
      }
      nextStatus = 'accepted';
      label = 'Confirmed by service provider';
    } else if (action === 'decline' && (isProvider || isAdmin)) {
      nextStatus = 'declined';
      booking.cancelReason = cancelReason || 'Schedule unavailable';
      label = 'Declined by service provider';
    } else if (action === 'en_route' && (isProvider || isAdmin)) {
      nextStatus = 'en_route';
      const mins = Number(etaMinutes) || 25;
      booking.etaMinutes = mins;
      booking.expectedArrivalAt = new Date(Date.now() + mins * 60 * 1000);
      label = `Service provider on the way (ETA ~${mins} mins)`;
    } else if (action === 'start_work' && (isProvider || isAdmin)) {
      nextStatus = 'in_progress';
      booking.etaMinutes = 0;
      label = 'Service provider arrived and started work';
    } else if (action === 'work_done' && (isProvider || isAdmin)) {
      nextStatus = 'work_done';
      label = 'Work marked finished — awaiting homeowner confirmation';
    } else if (action === 'complete' && (isClient || isAdmin)) {
      nextStatus = 'completed';
      label = 'Job confirmed completed by homeowner';
      await User.findByIdAndUpdate(booking.provider, {
        $inc: { 'credibility.completedJobs': 1 }
      });
    } else if (action === 'reschedule' && (isClient || isProvider || isAdmin)) {
      if (scheduledDate) booking.scheduledDate = scheduledDate;
      if (timeSlot) booking.timeSlot = timeSlot;
      nextStatus = isProvider ? 'accepted' : 'requested';
      label = `Rescheduled to ${booking.scheduledDate} (${booking.timeSlot})`;
    } else if (action === 'cancel') {
      nextStatus = 'cancelled';
      booking.cancelReason = cancelReason || 'Cancelled by user';
      label = isClient ? 'Cancelled by homeowner' : 'Cancelled by service provider';
    } else {
      return res.status(400).json({ error: 'Invalid status action for your role' });
    }

    booking.status = nextStatus;
    booking.timeline.push({
      status: nextStatus,
      label,
      actorRole: isProvider ? 'provider' : 'client'
    });
    await booking.save();

    if (['completed', 'cancelled', 'declined'].includes(nextStatus)) {
      await recalculateProviderCredibility(booking.provider).catch(() => {});
    }

    const populated = await Booking.findById(booking._id)
      .populate('client', SAFE_USER_FIELDS)
      .populate('provider', SAFE_USER_FIELDS)
      .lean();

    // Sync activeEta with linked Conversation & emit real-time updates
    const conv = await Conversation.findOne({
      participants: { $all: [booking.client, booking.provider], $size: 2 }
    });
    if (conv) {
      if (nextStatus === 'en_route') {
        conv.linkedBooking = booking._id;
        conv.activeEta = {
          minutes: booking.etaMinutes || 25,
          expectedArrivalAt: booking.expectedArrivalAt,
          statusText: label,
          updatedAt: new Date(),
          updatedBy: req.user._id
        };
        await conv.save();
        emitToUsers([booking.client, booking.provider], 'eta:updated', {
          conversationId: String(conv._id),
          activeEta: conv.activeEta,
          bookingId: String(booking._id),
          bookingStatus: nextStatus
        });
      } else if (['in_progress', 'work_done', 'completed', 'cancelled', 'declined'].includes(nextStatus)) {
        conv.activeEta = {
          minutes: 0,
          expectedArrivalAt: null,
          statusText: '',
          updatedAt: new Date(),
          updatedBy: req.user._id
        };
        await conv.save();
        emitToUsers([booking.client, booking.provider], 'eta:updated', {
          conversationId: String(conv._id),
          activeEta: conv.activeEta,
          bookingId: String(booking._id),
          bookingStatus: nextStatus
        });
      }
    }

    const notifyRecipientId = isProvider ? booking.client : booking.provider;
    await createAndEmitNotification({
      recipientId: notifyRecipientId,
      actorId: req.user._id,
      type: action === 'en_route' ? 'eta_updated' : 'booking_status',
      title: `Booking #${booking.bookingCode}: ${label}`,
      body: `${booking.packageName} · ${booking.area}`,
      linkUrl: `/dashboard?highlight=${booking._id}`
    }).catch(() => {});

    return res.json({ booking: populated });
  } catch (err) {
    console.error('PATCH /api/bookings/:id/status error:', err);
    return res.status(400).json({ error: 'Could not update booking status' });
  }
});

module.exports = router;
