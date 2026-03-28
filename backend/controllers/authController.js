const User = require('../models/User');
const NGO = require('../models/NGO');
const jwt = require('jsonwebtoken');

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET || 'trustchain_secret', {
  expiresIn: process.env.JWT_EXPIRE || '7d'
});

exports.register = async (req, res) => {
  try {
    const { name, email, password, role, phone, address } = req.body;
    if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Provide name, email and password' });
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered' });
    const userRole = role === 'ngo' ? 'ngo' : 'donor';
    const user = await User.create({ name, email, password, role: userRole, phone, address });
    const token = signToken(user._id);
    res.status(201).json({
      success: true, message: 'Registration successful', token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Provide email and password' });
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    const token = signToken(user._id);
    let ngoData = null;
    if (user.role === 'ngo') ngoData = await NGO.findOne({ user: user._id }).select('_id orgName verificationStatus');
    res.json({
      success: true, message: 'Login successful', token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
      ngo: ngoData
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    let ngoData = null;
    if (user.role === 'ngo') ngoData = await NGO.findOne({ user: user._id });
    res.json({ success: true, user, ngo: ngoData });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
