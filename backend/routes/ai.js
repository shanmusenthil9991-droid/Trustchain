const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const aiService = require('../services/aiService');
const NGO = require('../models/NGO');

router.get('/trust-score/:ngoId', async (req, res) => {
  try {
    const score = await aiService.calculateTrustScore(req.params.ngoId);
    res.json({ success: true, trustScore: score });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/recalculate-all', protect, authorize('admin'), async (req, res) => {
  try {
    const ngos = await NGO.find({ verificationStatus: 'approved' });
    for (const ngo of ngos) {
      ngo.trustScore = await aiService.calculateTrustScore(ngo._id);
      await ngo.save();
    }
    res.json({ success: true, message: `Updated ${ngos.length} NGO scores` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});
module.exports = router;
