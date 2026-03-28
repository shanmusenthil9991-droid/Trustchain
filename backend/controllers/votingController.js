const Vote = require('../models/Vote');
const NGO = require('../models/NGO');

exports.createVote = async (req, res) => {
  try {
    const ngo = await NGO.findOne({ user: req.user._id });
    if (!ngo || ngo.verificationStatus !== 'approved') return res.status(403).json({ success: false, message: 'Only verified NGOs can create funding requests' });
    const { title, description, requestedAmount, purpose, deadline } = req.body;
    const vote = await Vote.create({ ngo: ngo._id, title, description, requestedAmount, purpose, deadline: new Date(deadline) });
    res.status(201).json({ success: true, vote });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getVotes = async (req, res) => {
  try {
    const votes = await Vote.find({ status: 'active' }).populate('ngo', 'orgName category trustScore').sort('-createdAt');
    res.json({ success: true, votes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.castVote = async (req, res) => {
  try {
    const { voteChoice, reason } = req.body;
    const vote = await Vote.findById(req.params.id);
    if (!vote) return res.status(404).json({ success: false, message: 'Voting request not found' });
    if (vote.status !== 'active') return res.status(400).json({ success: false, message: 'Voting is closed' });
    if (new Date() > vote.deadline) {
      vote.status = 'expired';
      await vote.save();
      return res.status(400).json({ success: false, message: 'Voting deadline passed' });
    }
    const alreadyVoted = vote.votes.find(v => v.voter.toString() === req.user._id.toString());
    if (alreadyVoted) return res.status(400).json({ success: false, message: 'You have already voted' });
    vote.votes.push({ voter: req.user._id, vote: voteChoice, reason });
    if (voteChoice === 'approve') vote.approveCount += 1;
    else vote.rejectCount += 1;
    // Auto-resolve if quorum reached
    const total = vote.approveCount + vote.rejectCount;
    if (total >= 10) {
      vote.status = vote.approveCount > vote.rejectCount ? 'approved' : 'rejected';
      vote.result = `${vote.approveCount} approve, ${vote.rejectCount} reject`;
    }
    await vote.save();
    res.json({ success: true, message: 'Vote cast successfully', vote });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
