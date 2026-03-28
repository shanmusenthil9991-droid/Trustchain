const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['donor', 'ngo', 'admin'], default: 'donor' },
  avatar: { type: String, default: '' },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  totalDonated: { type: Number, default: 0 },
  badges: [{ type: String }],
  isActive: { type: Boolean, default: true },
  walletAddress: { type: String, default: '' },
  donationCount: { type: Number, default: 0 },
  impactScore: { type: Number, default: 0 }
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.assignBadges = function() {
  const badges = [];
  if (this.totalDonated >= 1000) badges.push('Gold Donor');
  if (this.totalDonated >= 500) badges.push('Silver Donor');
  if (this.totalDonated >= 100) badges.push('Bronze Donor');
  if (this.donationCount >= 10) badges.push('Loyal Supporter');
  if (this.donationCount >= 1) badges.push('First Donation');
  this.badges = badges;
};

module.exports = mongoose.model('User', userSchema);
