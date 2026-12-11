const express = require('express');
const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const { requireAuth } = require('../middleware/authMiddleware');
const { SAFE_PARTICIPANT_FIELDS } = require('../realtime/socketHub');

const router = express.Router();

// GET /api/notifications — Recent notifications + unread badge count
router.get('/', requireAuth, async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id })
        .populate('actor', SAFE_PARTICIPANT_FIELDS)
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
      Notification.countDocuments({ recipient: req.user._id, isRead: false })
    ]);

    return res.json({
      unreadCount,
      notifications
    });
  } catch (err) {
    console.error('GET /api/notifications error:', err);
    return res.status(500).json({ error: 'Failed to load notifications' });
  }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', requireAuth, async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    return res.json({ ok: true, unreadCount: 0 });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to mark notifications as read' });
  }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', requireAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    )
      .populate('actor', SAFE_PARTICIPANT_FIELDS)
      .lean();

    if (!notif) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false
    });

    return res.json({ notification: notif, unreadCount });
  } catch (_err) {
    return res.status(500).json({ error: 'Failed to update notification' });
  }
});

module.exports = router;
