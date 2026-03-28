const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  ngo: { type: mongoose.Schema.Types.ObjectId, ref: 'NGO', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  requestedAmount: { type: Number, required: true },
  purpose: { type: String, required: true },
  deadline: { type: Date, required: true },
  votes: [{
    voter: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    vote: { type: String, enum: ['approve', 'reject'] },
    reason: String,
    votedAt: { type: Date, default: Date.now }
  }],
  approveCount: { type: Number, default: 0 },
  rejectCount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['active', 'approved', 'rejected', 'expired'],
    default: 'active'
  },
  result: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Vote', voteSchema);
