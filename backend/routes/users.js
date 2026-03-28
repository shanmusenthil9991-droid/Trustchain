const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const Donation = require('../models/Donation');

router.get('/dashboard', protect, async (req, res) => {
  try {
    const donations = await Donation.find({ donor: req.user._id, status: 'completed' })
      .populate('ngo', 'orgName category location trustScore').sort('-createdAt');
    const user = await User.findById(req.user._id);
    const totalDonated = donations.reduce((s, d) => s + d.amount, 0);
    const ngoCount = new Set(donations.map(d => d.ngo?._id?.toString())).size;
    const categoryBreakdown = {};
    donations.forEach(d => { categoryBreakdown[d.category] = (categoryBreakdown[d.category] || 0) + d.amount; });
    const peopleHelped = donations.reduce((s, d) => s + (d.impact?.peopleHelped || 0), 0);
    res.json({ success: true, user, stats: { totalDonated, donationCount: donations.length, ngoCount, categoryBreakdown, peopleHelped }, recentDonations: donations.slice(0, 5) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/profile', protect, async (req, res) => {
  try {
    const { name, phone, address, walletAddress } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { name, phone, address, walletAddress }, { new: true });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
