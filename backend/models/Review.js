const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
      index: true
    },
    bookingCode: { type: String, default: '' },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
      index: true
    },
    serviceTitle: { type: String, default: '' },
    tradeCategory: { type: String, default: '' },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    city: { type: String, default: 'Karachi' },
    area: { type: String, default: '' },
    overallRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    subRatings: {
      skillQuality: { type: Number, min: 1, max: 5, required: true },
      punctuality: { type: Number, min: 1, max: 5, required: true },
      behavior: { type: Number, min: 1, max: 5, required: true },
      fairPricing: { type: Number, min: 1, max: 5, required: true }
    },
    endorsementTags: {
      type: [String],
      default: []
    },
    comment: {
      type: String,
      default: '',
      trim: true
    },
    voiceReviewUrl: {
      type: String,
      default: ''
    },
    workPhotos: {
      type: [String],
      default: []
    },
    providerReply: {
      text: { type: String, default: '' },
      repliedAt: { type: Date, default: null }
    },
    isVerifiedBooking: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

ReviewSchema.index({ reviewee: 1, createdAt: -1 });
// Prevent duplicate reviews on the same booking when booking is present
ReviewSchema.index(
  { booking: 1, reviewer: 1 },
  {
    unique: true,
    partialFilterExpression: { booking: { $type: 'objectId' } }
  }
);

module.exports = mongoose.model('Review', ReviewSchema);
