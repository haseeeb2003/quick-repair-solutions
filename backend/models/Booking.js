const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null
    },
    serviceTitle: { type: String, required: true },
    tradeCategory: { type: String, required: true },
    packageName: { type: String, default: 'Inspection & Diagnosis' },
    estimatedRatePkr: { type: Number, default: 500 },
    urgency: {
      type: String,
      enum: ['urgent_today', 'scheduled'],
      default: 'scheduled'
    },
    scheduledDate: { type: String, required: true }, // YYYY-MM-DD
    timeSlot: {
      type: String,
      enum: ['Morning (9 AM – 12 PM)', 'Afternoon (12 PM – 4 PM)', 'Evening (4 PM – 8 PM)', 'Urgent · ASAP Today'],
      default: 'Morning (9 AM – 12 PM)'
    },
    city: { type: String, required: true },
    area: { type: String, required: true },
    addressLine: { type: String, required: true },
    landmark: { type: String, default: '' },
    clientLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        default: [67.0924, 24.9207]
      }
    },
    problemNote: { type: String, default: '' },
    problemVoiceUrl: { type: String, default: '' },
    status: {
      type: String,
      enum: [
        'requested',
        'accepted',
        'en_route',
        'in_progress',
        'work_done',
        'completed',
        'declined',
        'cancelled'
      ],
      default: 'requested',
      index: true
    },
    etaMinutes: { type: Number, default: null },
    expectedArrivalAt: { type: Date, default: null },
    cancelReason: { type: String, default: '' },
    isReviewed: { type: Boolean, default: false, index: true },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
      default: null
    },
    timeline: {
      type: [
        {
          status: String,
          label: String,
          actorRole: String,
          createdAt: { type: Date, default: Date.now }
        }
      ],
      default: []
    }
  },
  { timestamps: true }
);

BookingSchema.index({ provider: 1, scheduledDate: 1, timeSlot: 1, status: 1 });

module.exports = mongoose.model('Booking', BookingSchema);
