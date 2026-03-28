const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const blockchainService = require('../services/blockchainService');
const Donation = require('../models/Donation');

router.get('/tx/:hash', protect, async (req, res) => {
  try {
    const tx = await blockchainService.getDonationFromChain(req.params.hash);
    res.json({ success: true, transaction: tx });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/verify/:donationId', protect, async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.donationId);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
    res.json({ success: true, verified: donation.blockchainStatus === 'confirmed', txHash: donation.blockchainTxHash, status: donation.blockchainStatus });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});
module.exports = router;
