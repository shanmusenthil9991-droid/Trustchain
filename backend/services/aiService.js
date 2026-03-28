const Donation = require('../models/Donation');
const NGO = require('../models/NGO');

/**
 * AI Fraud Detection Engine
 * Assigns fraud score 0-100 (higher = more suspicious)
 */
exports.detectFraud = async ({ donorId, ngoId, amount }) => {
  let score = 0;
  const reasons = [];

  try {
    // Rule 1: Abnormal donation spike (donor donated >5x their average in last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentDonations = await Donation.find({ donor: donorId, createdAt: { $gte: thirtyDaysAgo }, status: 'completed' });
    if (recentDonations.length > 0) {
      const avgAmount = recentDonations.reduce((s, d) => s + d.amount, 0) / recentDonations.length;
      if (amount > avgAmount * 5 && amount > 10000) { score += 30; reasons.push('Abnormal donation spike'); }
    }

    // Rule 2: Very high single donation (>100,000 INR)
    if (amount > 100000) { score += 20; reasons.push('High single donation'); }

    // Rule 3: Multiple donations to same NGO in 1 hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentSameNGO = await Donation.countDocuments({ donor: donorId, ngo: ngoId, createdAt: { $gte: oneHourAgo } });
    if (recentSameNGO >= 3) { score += 25; reasons.push('Multiple rapid donations to same NGO'); }

    // Rule 4: NGO with missing data / low trust score
    const ngo = await NGO.findById(ngoId);
    if (ngo) {
      if (!ngo.website || !ngo.contactPhone) { score += 10; reasons.push('NGO missing contact details'); }
      if (ngo.proofOfWork.length === 0 && ngo.totalReceived > 50000) { score += 15; reasons.push('NGO inactive - no proof of work submitted'); }
      if (ngo.trustScore < 30) { score += 15; reasons.push('Low NGO trust score'); }
    }

    // Rule 5: New account with large donation
    const donor = await require('../models/User').findById(donorId);
    const accountAgeHours = (Date.now() - new Date(donor.createdAt).getTime()) / (1000 * 60 * 60);
    if (accountAgeHours < 24 && amount > 5000) { score += 20; reasons.push('New account with large donation'); }

    score = Math.min(100, score);
    return { score, flagged: score >= 40, reason: reasons.join('; ') };
  } catch (err) {
    return { score: 0, flagged: false, reason: '' };
  }
};

/**
 * Calculate NGO Trust Score (0-100)
 */
exports.calculateTrustScore = async (ngoId) => {
  let score = 50; // base score

  try {
    const ngo = await NGO.findById(ngoId);
    if (!ngo) return 50;

    // +10 for registration documents
    if (ngo.documents.length >= 2) score += 10;

    // +15 for active proof of work
    const proofCount = ngo.proofOfWork.length;
    if (proofCount >= 5) score += 15;
    else if (proofCount >= 2) score += 10;
    else if (proofCount >= 1) score += 5;

    // +10 for consistent donation activity
    const recentDonations = await Donation.countDocuments({ ngo: ngoId, createdAt: { $gte: new Date(Date.now() - 90*24*60*60*1000) } });
    if (recentDonations >= 10) score += 10;
    else if (recentDonations >= 3) score += 5;

    // -10 for inactivity (no proof in 60 days but has donations)
    if (ngo.totalReceived > 10000 && proofCount === 0) score -= 10;

    // +10 for complete profile
    if (ngo.website && ngo.contactPhone && ngo.description.length > 100) score += 10;

    // +5 for geo-location set
    if (ngo.location.coordinates[0] !== 0) score += 5;

    // Flag check
    const flaggedDonations = await Donation.countDocuments({ ngo: ngoId, flagged: true });
    if (flaggedDonations > 5) score -= 15;

    return Math.max(0, Math.min(100, score));
  } catch (err) {
    return 50;
  }
};
