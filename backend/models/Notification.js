const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    type: {
      type: String,
      enum: [
        'new_message',
        'voice_message',
        'booking_request',
        'booking_status',
        'eta_updated',
        'missed_call',
        'new_review',
        'verification_update',
        'account_notice'
      ],
      default: 'new_message'
    },
    title: {
      type: String,
      required: true
    },
    body: {
      type: String,
      default: ''
    },
    linkUrl: {
      type: String,
      default: '/dashboard'
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  { timestamps: true }
);

NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
