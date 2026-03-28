const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const donationSchema = new mongoose.Schema({
  transactionId: { type: String, default: () => 'TXN-' + uuidv4().slice(0, 8).toUpperCase(), unique: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ngo: { type: mongoose.Schema.Types.ObjectId, ref: 'NGO', required: true },
  amount: { type: Number, required: true, min: 1 },
  currency: { type: String, default: 'INR' },
  category: {
    type: String,
    enum: ['food', 'education', 'healthcare', 'infrastructure', 'other'],
    default: 'other'
  },
  message: { type: String, default: '' },
  isAnonymous: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentMethod: { type: String, default: 'simulation' },
  blockchainTxHash: { type: String, default: '' },
  blockNumber: { type: Number, default: 0 },
  blockchainStatus: {
    type: String,
    enum: ['not_submitted', 'pending', 'confirmed', 'failed'],
    default: 'not_submitted'
  },
  fraudScore: { type: Number, default: 0 },
  flagged: { type: Boolean, default: false },
  flagReason: { type: String, default: '' },
  timeline: [{
    status: String,
    message: String,
    timestamp: { type: Date, default: Date.now }
  }],
  impact: {
    peopleHelped: { type: Number, default: 0 },
    description: { type: String, default: '' }
  }
}, { timestamps: true });

module.exports = mongoose.model('Donation', donationSchema);
