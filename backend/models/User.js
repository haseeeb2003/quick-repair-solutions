const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phoneNumber: { type: String, required: true, unique: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['client', 'laborer', 'admin', 'user', 'serviceProvider'],
      default: 'client'
    },
    avatarUrl: { type: String, default: '/brand/default-avatar.svg' },
    preferredLanguage: { type: String, enum: ['en', 'ur'], default: 'en' },

    // Hard-labor skilled craft fields
    primaryTrade: { type: String, default: '' },
    profession: { type: String, default: '' }, // display headline e.g. "Master House Electrician (12 Yrs)"
    skills: { type: [String], default: [] },
    bio: { type: String, default: '' },
    bioUr: { type: String, default: '' },
    voiceBioUrl: { type: String, default: '' },
    experienceYears: { type: Number, default: 2 },
    startingVisitFeePkr: { type: Number, default: 500 },
    isAvailableNow: { type: Boolean, default: true },
    workingHours: {
      start: { type: String, default: '08:00' },
      end: { type: String, default: '21:00' },
      days: {
        type: [String],
        default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      }
    },
    serviceRadiusKm: { type: Number, default: 12 },

    // Geospatial proximity location (GeoJSON [lng, lat])
    city: { type: String, default: 'Karachi', index: true },
    area: { type: String, default: 'Gulshan-e-Iqbal' },
    addressLine: { type: String, default: '' },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [67.0924, 24.9207]
      }
    },

    portfolioPhotos: {
      type: [
        {
          url: String,
          caption: String
        }
      ],
      default: []
    },
    workHistoryHighlights: {
      type: [
        {
          clientName: String,
          area: String,
          jobTitle: String,
          rating: Number,
          comment: String,
          completedDate: String
        }
      ],
      default: []
    },

    savedLaborers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    savedServices: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],

    verification: {
      isPhoneVerified: { type: Boolean, default: true },
      isIdentityVerified: { type: Boolean, default: false },
      status: {
        type: String,
        enum: ['unsubmitted', 'pending', 'verified', 'rejected'],
        default: 'unsubmitted'
      },
      documentUrls: { type: [String], default: [] },
      badgeLabel: { type: String, default: '' }
    },

    credibility: {
      score: { type: Number, default: 72, index: true },
      tier: {
        type: String,
        enum: ['New Provider', 'New Worker', 'Verified Skilled', 'Trusted Pro', 'Top Rated Pro'],
        default: 'New Provider'
      },
      averageRating: { type: Number, default: 0 },
      totalReviews: { type: Number, default: 0 },
      completedJobs: { type: Number, default: 0 },
      repeatClients: { type: Number, default: 0 },
      onTimeRate: { type: Number, default: 100 },
      responseRate: { type: Number, default: 100 },
      avgResponseMinutes: { type: Number, default: 12 },
      subRatings: {
        skillQuality: { type: Number, default: 0 },
        punctuality: { type: Number, default: 0 },
        behavior: { type: Number, default: 0 },
        fairPricing: { type: Number, default: 0 }
      }
    },

    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'warning'],
      default: 'active'
    },
    lastSeenAt: { type: Date, default: Date.now },
    resetOtpCode: { type: String, default: null },
    resetOtpExpiresAt: { type: Date, default: null }
  },
  { timestamps: true }
);

UserSchema.index({ location: '2dsphere' });
UserSchema.index({ role: 1, primaryTrade: 1, city: 1, 'credibility.score': -1 });

// Normalize legacy role values automatically
UserSchema.methods.normalizedRole = function () {
  if (this.role === 'user') return 'client';
  if (this.role === 'serviceProvider') return 'laborer';
  return this.role;
};

module.exports = mongoose.model('User', UserSchema);
