const mongoose = require('mongoose');

const ConversationSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      }
    ],
    linkedBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null
    },
    lastMessageText: {
      type: String,
      default: 'Conversation opened on QuickRepair'
    },
    lastMessageType: {
      type: String,
      enum: ['text', 'voice', 'image', 'location', 'eta_update', 'call_log'],
      default: 'text'
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    unreadCounts: {
      type: Map,
      of: Number,
      default: {}
    },
    activeEta: {
      minutes: { type: Number, default: 0 },
      expectedArrivalAt: { type: Date, default: null },
      statusText: { type: String, default: '' },
      updatedAt: { type: Date, default: null },
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
    }
  },
  { timestamps: true }
);

ConversationSchema.index({ participants: 1, lastMessageAt: -1 });
ConversationSchema.index({ linkedBooking: 1 });

module.exports = mongoose.model('Conversation', ConversationSchema);
