const mongoose = require('mongoose');

const PackageTierSchema = new mongoose.Schema(
  {
    tierKey: {
      type: String,
      enum: ['visit_diagnosis', 'standard_repair', 'complete_overhaul'],
      required: true
    },
    tierName: { type: String, required: true },
    tierNameUr: { type: String, default: '' },
    description: { type: String, required: true },
    estimatedPricePkr: { type: Number, required: true },
    estimatedDuration: { type: String, default: '1 - 2 hours' },
    includedItems: { type: [String], default: [] }
  },
  { _id: false }
);

const ServiceSchema = new mongoose.Schema(
  {
    laborer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: { type: String, required: true, trim: true },
    titleUr: { type: String, default: '' },
    category: { type: String, required: true, index: true }, // id from HARD_LABOR_TRADES
    subSkills: { type: [String], default: [] },
    description: { type: String, required: true },
    descriptionUr: { type: String, default: '' },
    voiceDescriptionUrl: { type: String, default: '' },
    startingPricePkr: { type: Number, required: true, default: 500 },
    packages: { type: [PackageTierSchema], default: [] },
    addons: {
      type: [
        {
          title: String,
          estimatedPricePkr: Number
        }
      ],
      default: []
    },
    galleryUrls: { type: [String], default: [] },
    faqs: {
      type: [
        {
          question: String,
          answer: String
        }
      ],
      default: []
    },
    emergencySameDay: { type: Boolean, default: true },
    city: { type: String, default: 'Karachi', index: true },
    area: { type: String, default: '' },
    coveredAreas: { type: [String], default: [] },
    location: {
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
    averageRating: { type: Number, default: 4.8 },
    reviewsCount: { type: Number, default: 0 },
    bookingsCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

ServiceSchema.index({ location: '2dsphere' });
ServiceSchema.index({ title: 'text', description: 'text', subSkills: 'text' });

module.exports = mongoose.model('Service', ServiceSchema);
