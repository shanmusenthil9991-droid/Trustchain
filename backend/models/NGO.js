const mongoose = require('mongoose');

const ngoSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orgName: { type: String, required: true, trim: true },
  registrationNumber: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  category: {
    type: String,
    enum: ['Education', 'Healthcare', 'Food', 'Environment', 'Disaster Relief', 'Women Empowerment', 'Animal Welfare', 'Other'],
    required: true
  },
  website: { type: String, default: '' },
  contactEmail: { type: String, required: true },
  contactPhone: { type: String, required: true },
  address: { type: String, required: true },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] },
    city: String,
    state: String,
    country: { type: String, default: 'India' }
  },
  documents: [{
    name: String,
    url: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  verificationNote: { type: String, default: '' },
  verifiedAt: Date,
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  totalReceived: { type: Number, default: 0 },
  trustScore: { type: Number, default: 50, min: 0, max: 100 },
  fundBreakdown: {
    food: { type: Number, default: 0 },
    education: { type: Number, default: 0 },
    healthcare: { type: Number, default: 0 },
    infrastructure: { type: Number, default: 0 },
    other: { type: Number, default: 0 }
  },
  proofOfWork: [{
    title: String,
    description: String,
    mediaUrls: [String],
    donationRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation' },
    uploadedAt: { type: Date, default: Date.now },
    peopleHelped: Number,
    location: String
  }],
  isActive: { type: Boolean, default: true },
  walletAddress: { type: String, default: '' }
}, { timestamps: true });

ngoSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('NGO', ngoSchema);
