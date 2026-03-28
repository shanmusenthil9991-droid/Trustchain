const User = require('../models/User');
const NGO = require('../models/NGO');
const Donation = require('../models/Donation');
const aiService = require('../services/aiService');

exports.getDashboard = async (req, res) => {
  try {
    const [users, ngos, donations, pendingNGOs, flaggedDonations] = await Promise.all([
      User.countDocuments(),
      NGO.countDocuments({ verificationStatus: 'approved' }),
      Donation.countDocuments({ status: 'completed' }),
      NGO.find({ verificationStatus: 'pending' }).populate('user', 'name email').sort('-createdAt').limit(5),
      Donation.find({ flagged: true }).populate('donor', 'name').populate('ngo', 'orgName').sort('-createdAt').limit(10)
    ]);
    const totalFunds = await Donation.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, t: { $sum: '$amount' } } }]);
    res.json({ success: true, data: { users, ngos, donations, totalFunds: totalFunds[0]?.t || 0, pendingNGOs, flaggedDonations } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.verifyNGO = async (req, res) => {
  try {
    const { status, note } = req.body;
    const ngo = await NGO.findById(req.params.id).populate('user', 'name email');
    if (!ngo) return res.status(404).json({ success: false, message: 'NGO not found' });
    ngo.verificationStatus = status;
    ngo.verificationNote = note || '';
    ngo.verifiedAt = new Date();
    ngo.verifiedBy = req.user._id;
    if (status === 'approved') {
      const score = await aiService.calculateTrustScore(ngo._id);
      ngo.trustScore = score;
    }
    await ngo.save();
    res.json({ success: true, message: `NGO ${status}`, ngo });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAllNGOs = async (req, res) => {
  try {
    const { status } = req.query;
    const query = status ? { verificationStatus: status } : {};
    const ngos = await NGO.find(query).populate('user', 'name email').sort('-createdAt');
    res.json({ success: true, ngos });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: 'admin' } }).sort('-createdAt');
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAllDonations = async (req, res) => {
  try {
    const { flagged } = req.query;
    const query = flagged === 'true' ? { flagged: true } : {};
    const donations = await Donation.find(query)
      .populate('donor', 'name email').populate('ngo', 'orgName').sort('-createdAt').limit(100);
    res.json({ success: true, donations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.recalculateTrustScores = async (req, res) => {
  try {
    const ngos = await NGO.find({ verificationStatus: 'approved' });
    for (const ngo of ngos) {
      ngo.trustScore = await aiService.calculateTrustScore(ngo._id);
      await ngo.save();
    }
    res.json({ success: true, message: `Recalculated trust scores for ${ngos.length} NGOs` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
