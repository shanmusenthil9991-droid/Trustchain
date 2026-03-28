const NGO = require('../models/NGO');
const User = require('../models/User');
const Donation = require('../models/Donation');
const aiService = require('../services/aiService');

exports.registerNGO = async (req, res) => {
  try {
    const { orgName, registrationNumber, description, category, website, contactEmail, contactPhone, address, city, state, lat, lng } = req.body;
    const existing = await NGO.findOne({ user: req.user._id });
    if (existing) return res.status(400).json({ success: false, message: 'NGO already registered for this account' });
    const regExists = await NGO.findOne({ registrationNumber });
    if (regExists) return res.status(400).json({ success: false, message: 'Registration number already exists' });
    const ngo = await NGO.create({
      user: req.user._id, orgName, registrationNumber, description, category,
      website, contactEmail, contactPhone, address,
      location: { type: 'Point', coordinates: [parseFloat(lng) || 0, parseFloat(lat) || 0], city, state }
    });
    res.status(201).json({ success: true, message: 'NGO registered, awaiting verification', ngo });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAllNGOs = async (req, res) => {
  try {
    const { category, status, search, page = 1, limit = 12 } = req.query;
    const query = {};
    if (category) query.category = category;
    if (status) query.verificationStatus = status;
    else query.verificationStatus = 'approved';
    if (search) query.orgName = { $regex: search, $options: 'i' };
    const ngos = await NGO.find(query).populate('user', 'name email').skip((page-1)*limit).limit(parseInt(limit)).sort('-createdAt');
    const total = await NGO.countDocuments(query);
    res.json({ success: true, data: ngos, total, pages: Math.ceil(total/limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getNGO = async (req, res) => {
  try {
    const ngo = await NGO.findById(req.params.id).populate('user', 'name email');
    if (!ngo) return res.status(404).json({ success: false, message: 'NGO not found' });
    const recentDonations = await Donation.find({ ngo: ngo._id, status: 'completed' })
      .populate('donor', 'name').sort('-createdAt').limit(10);
    res.json({ success: true, data: ngo, recentDonations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.uploadDocuments = async (req, res) => {
  try {
    const ngo = await NGO.findOne({ user: req.user._id });
    if (!ngo) return res.status(404).json({ success: false, message: 'NGO not found' });
    const docs = req.files.map(f => ({ name: f.originalname, url: `/uploads/ngo-docs/${f.filename}` }));
    ngo.documents.push(...docs);
    await ngo.save();
    res.json({ success: true, message: 'Documents uploaded', documents: ngo.documents });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.uploadProofOfWork = async (req, res) => {
  try {
    const ngo = await NGO.findOne({ user: req.user._id });
    if (!ngo) return res.status(404).json({ success: false, message: 'NGO not found' });
    const { title, description, donationRef, peopleHelped, location } = req.body;
    const mediaUrls = req.files ? req.files.map(f => `/uploads/proof/${f.filename}`) : [];
    ngo.proofOfWork.push({ title, description, mediaUrls, donationRef, peopleHelped: parseInt(peopleHelped) || 0, location });
    // Update trust score after proof upload
    const trustScore = await aiService.calculateTrustScore(ngo._id);
    ngo.trustScore = trustScore;
    await ngo.save();
    res.json({ success: true, message: 'Proof of work uploaded', trustScore });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getNGOStats = async (req, res) => {
  try {
    const ngo = await NGO.findOne({ user: req.user._id });
    if (!ngo) return res.status(404).json({ success: false, message: 'NGO not found' });
    const donations = await Donation.find({ ngo: ngo._id, status: 'completed' });
    const totalDonors = new Set(donations.map(d => d.donor.toString())).size;
    const monthlyData = {};
    donations.forEach(d => {
      const month = new Date(d.createdAt).toISOString().slice(0, 7);
      monthlyData[month] = (monthlyData[month] || 0) + d.amount;
    });
    res.json({
      success: true,
      stats: {
        totalReceived: ngo.totalReceived,
        totalDonations: donations.length,
        totalDonors,
        trustScore: ngo.trustScore,
        fundBreakdown: ngo.fundBreakdown,
        proofCount: ngo.proofOfWork.length,
        monthlyData
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getNearbyNGOs = async (req, res) => {
  try {
    const { lat, lng, radius = 50000 } = req.query;
    const ngos = await NGO.find({
      verificationStatus: 'approved',
      location: { $near: { $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] }, $maxDistance: parseInt(radius) } }
    }).limit(20);
    res.json({ success: true, data: ngos });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
