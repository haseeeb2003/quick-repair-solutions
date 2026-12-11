const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    messageType: {
      type: String,
      enum: ['text', 'voice', 'image', 'location', 'eta_update', 'call_log'],
      default: 'text'
    },
    text: {
      type: String,
      default: ''
    },
    mediaUrl: {
      type: String,
      default: ''
    },
    audioDurationSec: {
      type: Number,
      default: 0
    },
    locationPin: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      addressLabel: { type: String, default: '' },
      landmark: { type: String, default: '' }
    },
    etaUpdate: {
      minutes: { type: Number, default: 0 },
      expectedArrivalAt: { type: Date, default: null },
      statusLabel: { type: String, default: '' }
    },
    callLog: {
      status: {
        type: String,
        enum: ['completed', 'missed', 'declined'],
        default: 'completed'
      },
      durationSec: { type: Number, default: 0 },
      initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
    },
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  { timestamps: true }
);

MessageSchema.index({ conversation: 1, createdAt: 1 });

module.exports = mongoose.model('Message', MessageSchema);
