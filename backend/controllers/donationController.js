const Donation = require('../models/Donation');
const NGO = require('../models/NGO');
const User = require('../models/User');
const blockchainService = require('../services/blockchainService');
const aiService = require('../services/aiService');

exports.createDonation = async (req, res) => {
  try {
    const { ngoId, amount, category, message, isAnonymous } = req.body;
    if (!ngoId || !amount) return res.status(400).json({ success: false, message: 'NGO and amount required' });
    if (amount < 1) return res.status(400).json({ success: false, message: 'Minimum donation is ₹1' });

    const ngo = await NGO.findById(ngoId);
    if (!ngo) return res.status(404).json({ success: false, message: 'NGO not found' });
    if (ngo.verificationStatus !== 'approved') return res.status(400).json({ success: false, message: 'NGO not verified' });

    // AI Fraud Detection
    const fraudResult = await aiService.detectFraud({ donorId: req.user._id, ngoId, amount });

    const donation = await Donation.create({
      donor: req.user._id, ngo: ngoId, amount: parseFloat(amount),
      category: category || 'other', message, isAnonymous: isAnonymous || false,
      status: 'pending', fraudScore: fraudResult.score, flagged: fraudResult.flagged,
      flagReason: fraudResult.reason,
      timeline: [{ status: 'initiated', message: 'Donation initiated', timestamp: new Date() }]
    });

    // Simulate payment processing
    await new Promise(r => setTimeout(r, 1000));
    donation.status = 'completed';
    donation.timeline.push({ status: 'payment_confirmed', message: 'Payment confirmed', timestamp: new Date() });

    // Blockchain submission
    let txHash = '';
    try {
      txHash = await blockchainService.submitDonation(req.user._id.toString(), ngoId.toString(), amount);
      donation.blockchainTxHash = txHash;
      donation.blockchainStatus = 'confirmed';
      donation.timeline.push({ status: 'blockchain_confirmed', message: `Blockchain TX: ${txHash}`, timestamp: new Date() });
    } catch (e) {
      donation.blockchainStatus = 'failed';
      donation.timeline.push({ status: 'blockchain_failed', message: 'Blockchain submission failed, recorded off-chain', timestamp: new Date() });
    }

    await donation.save();

    // Update NGO stats
    ngo.totalReceived += parseFloat(amount);
    ngo.fundBreakdown[category || 'other'] = (ngo.fundBreakdown[category || 'other'] || 0) + parseFloat(amount);
    await ngo.save();

    // Update donor stats
    const donor = await User.findById(req.user._id);
    donor.totalDonated += parseFloat(amount);
    donor.donationCount += 1;
    donor.assignBadges();
    await donor.save();

    // Real-time event
    const io = req.app.get('io');
    if (io) {
      io.to(`ngo-${ngoId}`).emit('new-donation', { amount, category, transactionId: donation.transactionId });
      io.emit('donation-feed', { orgName: ngo.orgName, amount, category, transactionId: donation.transactionId });
    }

    res.status(201).json({ success: true, message: 'Donation successful!', donation: await donation.populate('ngo', 'orgName category') });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getMyDonations = async (req, res) => {
  try {
    const donations = await Donation.find({ donor: req.user._id })
      .populate('ngo', 'orgName category location trustScore').sort('-createdAt');
    const totalDonated = donations.filter(d => d.status === 'completed').reduce((s, d) => s + d.amount, 0);
    const ngoCount = new Set(donations.map(d => d.ngo?._id?.toString())).size;
    res.json({ success: true, donations, stats: { totalDonated, donationCount: donations.length, ngoCount } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getDonationById = async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('donor', 'name email').populate('ngo', 'orgName category location trustScore walletAddress');
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
    res.json({ success: true, donation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getLiveFeed = async (req, res) => {
  try {
    const donations = await Donation.find({ status: 'completed' })
      .populate('donor', 'name').populate('ngo', 'orgName category')
      .sort('-createdAt').limit(20);
    res.json({ success: true, donations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getPlatformStats = async (req, res) => {
  try {
    const [totalDonations, totalAmount, ngoCount, donorCount] = await Promise.all([
      Donation.countDocuments({ status: 'completed' }),
      Donation.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      NGO.countDocuments({ verificationStatus: 'approved' }),
      User.countDocuments({ role: 'donor' })
    ]);
    const categoryBreakdown = await Donation.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } }
    ]);
    res.json({
      success: true,
      stats: {
        totalDonations, totalAmount: totalAmount[0]?.total || 0,
        ngoCount, donorCount, categoryBreakdown
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
