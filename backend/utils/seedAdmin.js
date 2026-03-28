const User = require('../models/User');

module.exports = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@trustchain.org';
    const existing = await User.findOne({ email: adminEmail });
    if (!existing) {
      await User.create({
        name: 'TrustChain Admin',
        email: adminEmail,
        password: process.env.ADMIN_PASSWORD || 'Admin@123456',
        role: 'admin'
      });
      console.log('Admin user seeded');
    }
  } catch (err) {
    console.error('Seed error:', err.message);
  }
};
