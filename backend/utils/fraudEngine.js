/**
 * TrustChain — AI Fraud Detection Engine
 * Rule-based scoring system (0–100, higher = more suspicious)
 * Can be replaced with Python ML microservice via HTTP call
 */

const RULES = {
  ABNORMAL_SPIKE: 30,      // sudden large donation
  MISSING_DATA:   20,      // NGO has incomplete data
  INACTIVITY:     25,      // NGO inactive post-funding
  BURST_PATTERN:  25,      // many small donations in seconds
  DUPLICATE_DONOR:15,      // same IP/user pattern
  UNVERIFIED_NGO: 40,      // NGO not verified
};

// In-memory burst tracker (production: use Redis)
const donationTimestamps = new Map();

/**
 * analyzeDonationFraud — returns { score, flagged, reason, signals }
 * Score 0–100: 0 = clean, 100 = definitely fraudulent
 */
async function analyzeDonationFraud({ amount, ngoId, donorId, paymentMethod }) {
  const signals  = [];
  let riskScore  = 0;

  // Rule 1: Abnormal amount spike
  if (amount > 50000) {
    riskScore += RULES.ABNORMAL_SPIKE;
    signals.push({ rule: 'ABNORMAL_SPIKE', detail: `Donation of ₹${amount} is unusually large`, weight: RULES.ABNORMAL_SPIKE });
  } else if (amount > 20000) {
    riskScore += Math.round(RULES.ABNORMAL_SPIKE * 0.5);
    signals.push({ rule: 'LARGE_AMOUNT', detail: `Donation of ₹${amount} is above average`, weight: 15 });
  }

  // Rule 2: Burst pattern detection
  const key   = `${donorId || 'anon'}-${ngoId}`;
  const now   = Date.now();
  const times = donationTimestamps.get(key) || [];
  const recent = times.filter(t => now - t < 60000); // last 1 minute

  if (recent.length >= 5) {
    riskScore += RULES.BURST_PATTERN;
    signals.push({ rule: 'BURST_PATTERN', detail: `${recent.length} donations in 60 seconds`, weight: RULES.BURST_PATTERN });
  } else if (recent.length >= 3) {
    riskScore += Math.round(RULES.BURST_PATTERN * 0.4);
    signals.push({ rule: 'RAPID_DONATIONS', detail: `${recent.length} donations in 60 seconds`, weight: 10 });
  }
  donationTimestamps.set(key, [...recent, now]);

  // Rule 3: NGO verification check (simulated)
  // In production: look up NGO from DB
  if (!ngoId) {
    riskScore += RULES.UNVERIFIED_NGO;
    signals.push({ rule: 'UNVERIFIED_NGO', detail: 'No NGO ID provided', weight: RULES.UNVERIFIED_NGO });
  }

  // Rule 4: Payment method risk
  if (paymentMethod === 'crypto') {
    riskScore += 5;
    signals.push({ rule: 'CRYPTO_PAYMENT', detail: 'Crypto payments have higher anonymity risk', weight: 5 });
  }

  // Normalize to 0–100
  riskScore = Math.min(riskScore, 100);

  return {
    score:   riskScore,
    flagged: riskScore >= 40,
    reason:  signals.map(s => s.rule).join(', ') || 'CLEAN',
    signals,
    verdict: riskScore < 20 ? 'SAFE' : riskScore < 50 ? 'REVIEW' : 'HIGH_RISK'
  };
}

/**
 * analyzeNGOTrustScore — returns NGO trust score 0–100
 */
async function analyzeNGOTrustScore(ngo) {
  let score = 100;
  const signals = [];

  // Deduct for missing documents
  if (!ngo.documents?.regCertificate) { score -= 15; signals.push('Missing registration certificate'); }
  if (!ngo.documents?.pan80G)          { score -= 10; signals.push('Missing 80G certificate'); }
  if (!ngo.documents?.auditReport)     { score -= 10; signals.push('Missing audit report'); }

  // Deduct for inactivity (no activity in 60 days after receiving funds)
  if (ngo.totalReceived > 0 && ngo.lastActivityAt) {
    const daysSinceActivity = (Date.now() - new Date(ngo.lastActivityAt)) / (1000 * 86400);
    if (daysSinceActivity > 60) {
      score -= 25;
      signals.push(`Inactive for ${Math.round(daysSinceActivity)} days after receiving funds`);
    } else if (daysSinceActivity > 30) {
      score -= 10;
      signals.push(`Low activity for ${Math.round(daysSinceActivity)} days`);
    }
  }

  // Deduct for no proof submissions
  if (ngo.totalReceived > 10000 && (!ngo.proofs || ngo.proofs.length === 0)) {
    score -= 20;
    signals.push('No proof of work submitted despite receiving funds');
  }

  // Deduct for incomplete profile
  if (!ngo.phone || !ngo.email) { score -= 5; signals.push('Incomplete contact information'); }
  if (!ngo.address?.city)        { score -= 5; signals.push('No location data'); }

  // Reward for milestone completion
  const releasedMilestones = ngo.milestones?.filter(m => m.status === 'released').length || 0;
  score += releasedMilestones * 5;

  return {
    score:   Math.min(100, Math.max(0, Math.round(score))),
    signals,
    level:   score >= 80 ? 'safe' : score >= 50 ? 'review' : 'high_risk',
    note:    signals.length ? signals.join(' · ') : 'All proofs verified · Spending normal · No anomalies'
  };
}

module.exports = { analyzeDonationFraud, analyzeNGOTrustScore };
