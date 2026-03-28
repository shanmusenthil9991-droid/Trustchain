/**
 * TrustChain — Full Demo Data Seeder
 * Run: node utils/seedData.js
 * Seeds admin, NGOs, donors, donations and votes into MongoDB
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User     = require('../models/User');
const NGO      = require('../models/NGO');
const Donation = require('../models/Donation');
const Vote     = require('../models/Vote');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/trustchain';

async function seed() {
  console.log('🌱 Connecting to MongoDB...');
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected:', MONGO_URI);

  // ── Wipe existing demo data ──────────────────────────────────────────
  await Promise.all([
    User.deleteMany({ email: { $ne: 'admin@trustchain.org' } }),
    NGO.deleteMany({}),
    Donation.deleteMany({}),
    Vote.deleteMany({}),
  ]);
  console.log('🗑️  Cleared old demo data');

  // ── Ensure admin exists ──────────────────────────────────────────────
  let admin = await User.findOne({ email: process.env.ADMIN_EMAIL || 'admin@trustchain.org' });
  if (!admin) {
    admin = await User.create({
      name: 'TrustChain Admin',
      email: process.env.ADMIN_EMAIL || 'admin@trustchain.org',
      password: process.env.ADMIN_PASSWORD || 'Admin@123456',
      role: 'admin',
    });
    console.log('👑 Admin created:', admin.email);
  } else {
    console.log('👑 Admin already exists:', admin.email);
  }

  // ── Create NGO accounts ──────────────────────────────────────────────
  const ngoAccounts = await User.create([
    { name: 'EduCare Foundation',  email: 'educare@ngo.trustchain.org',   password: 'NGO@123456', role: 'ngo' },
    { name: 'HealthFirst India',   email: 'health@ngo.trustchain.org',    password: 'NGO@123456', role: 'ngo' },
    { name: 'GreenEarth NGO',      email: 'green@ngo.trustchain.org',     password: 'NGO@123456', role: 'ngo' },
    { name: 'AnnaDaan Trust',      email: 'anna@ngo.trustchain.org',      password: 'NGO@123456', role: 'ngo' },
    { name: 'Helping Hands India', email: 'helping@ngo.trustchain.org',   password: 'NGO@123456', role: 'ngo' },
    { name: 'Clean Water India',   email: 'water@ngo.trustchain.org',     password: 'NGO@123456', role: 'ngo' },
  ]);
  console.log(`✅ Created ${ngoAccounts.length} NGO accounts`);

  // ── Create donor accounts ────────────────────────────────────────────
  const donors = await User.create([
    { name: 'Ravi Kumar',    email: 'ravi@donor.com',    password: 'Donor@123', role: 'donor', totalDonated: 12500, donationCount: 8 },
    { name: 'Priya Sharma',  email: 'priya@donor.com',   password: 'Donor@123', role: 'donor', totalDonated: 8200,  donationCount: 5 },
    { name: 'Karthik M.',    email: 'karthik@donor.com', password: 'Donor@123', role: 'donor', totalDonated: 32000, donationCount: 14 },
    { name: 'Anita Desai',   email: 'anita@donor.com',   password: 'Donor@123', role: 'donor', totalDonated: 5500,  donationCount: 3 },
    { name: 'Sanjay Patel',  email: 'sanjay@donor.com',  password: 'Donor@123', role: 'donor', totalDonated: 18000, donationCount: 11 },
    { name: 'Deepa Nair',    email: 'deepa@donor.com',   password: 'Donor@123', role: 'donor', totalDonated: 3000,  donationCount: 2 },
  ]);
  console.log(`✅ Created ${donors.length} donor accounts`);

  // ── Create NGO profiles ──────────────────────────────────────────────
  const ngoData = [
    {
      user: ngoAccounts[0]._id, orgName: 'EduCare Foundation',
      registrationNumber: 'NGO/TN/2020/001', category: 'Education',
      description: 'Digital education and computer literacy for underprivileged children in Tamil Nadu villages. We operate 12 learning centers across 6 districts.',
      website: 'https://educare.example.org', contactEmail: 'educare@ngo.trustchain.org',
      contactPhone: '+91-9876543210', address: 'No. 45, Anna Nagar, Chennai, Tamil Nadu - 600040',
      location: { type: 'Point', coordinates: [80.2707, 13.0827], city: 'Chennai', state: 'Tamil Nadu' },
      verificationStatus: 'approved', trustScore: 92, totalReceived: 145000,
      walletAddress: '0x742d35Cc6634C0532925a3b8D4C9C2B50e8b9132',
      documents: [
        { name: '12A Certificate.pdf', url: '/uploads/ngo-docs/educare_12a.pdf' },
        { name: '80G Certificate.pdf', url: '/uploads/ngo-docs/educare_80g.pdf' },
        { name: 'Registration Certificate.pdf', url: '/uploads/ngo-docs/educare_reg.pdf' },
      ],
      proofOfWork: [
        { title: '50 Students Enrolled in Digital Classes', description: 'New computer lab in Kanchipuram with 25 desktops. 50 students attending daily sessions.', peopleHelped: 50, location: 'Kanchipuram, TN', uploadedAt: new Date('2025-03-20') },
        { title: 'Library Inaugurated — 800 Books Donated', description: 'Reading library in Vellore with 800 donated books. Certificate from district education office.', peopleHelped: 120, location: 'Vellore, TN', uploadedAt: new Date('2025-02-28') },
        { title: 'Scholarship Program — 30 Students', description: '30 students from BPL families granted annual scholarships covering fees and books.', peopleHelped: 30, location: 'Chennai, TN', uploadedAt: new Date('2025-01-15') },
      ],
    },
    {
      user: ngoAccounts[1]._id, orgName: 'HealthFirst India',
      registrationNumber: 'NGO/MH/2019/002', category: 'Healthcare',
      description: 'Free medical camps, mobile health clinics and medicine distribution across rural districts of Maharashtra and Tamil Nadu.',
      website: 'https://healthfirst.example.org', contactEmail: 'health@ngo.trustchain.org',
      contactPhone: '+91-9876543211', address: 'Bandra West, Mumbai, Maharashtra - 400050',
      location: { type: 'Point', coordinates: [72.8777, 19.0760], city: 'Mumbai', state: 'Maharashtra' },
      verificationStatus: 'approved', trustScore: 88, totalReceived: 230000,
      walletAddress: '0x5B38Da6a701c568545dCfcB03FcB875f56beddC4',
      documents: [
        { name: 'Registration Certificate.pdf', url: '/uploads/ngo-docs/health_reg.pdf' },
        { name: 'FCRA Certificate.pdf', url: '/uploads/ngo-docs/health_fcra.pdf' },
      ],
      proofOfWork: [
        { title: 'Free Medical Camp — 320 Patients Treated', description: 'Mobile health unit in Erode district. Medicines and BP screening for 320 villagers.', peopleHelped: 320, location: 'Erode, TN', uploadedAt: new Date('2025-03-15') },
        { title: 'Vaccination Drive — 180 Children Immunized', description: 'HPV and routine childhood vaccinations in partnership with Tamil Nadu health dept.', peopleHelped: 180, location: 'Chennai, TN', uploadedAt: new Date('2025-02-22') },
      ],
    },
    {
      user: ngoAccounts[2]._id, orgName: 'GreenEarth NGO',
      registrationNumber: 'NGO/MH/2021/003', category: 'Environment',
      description: 'Tree plantation, water conservation, soil restoration and environmental sustainability projects across Maharashtra.',
      website: 'https://greenearth.example.org', contactEmail: 'green@ngo.trustchain.org',
      contactPhone: '+91-9876543212', address: 'Koregaon Park, Pune, Maharashtra - 411001',
      location: { type: 'Point', coordinates: [73.8567, 18.5204], city: 'Pune', state: 'Maharashtra' },
      verificationStatus: 'approved', trustScore: 61, totalReceived: 87000,
      walletAddress: '0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2',
      documents: [
        { name: 'Registration Certificate.pdf', url: '/uploads/ngo-docs/green_reg.pdf' },
      ],
      proofOfWork: [
        { title: '2,000 Trees Planted — Salem District', description: 'GPS coordinates logged for each sapling. Satellite imagery partially confirms locations.', peopleHelped: 0, location: 'Salem, TN', uploadedAt: new Date('2025-03-10') },
      ],
    },
    {
      user: ngoAccounts[3]._id, orgName: 'AnnaDaan Trust',
      registrationNumber: 'NGO/TN/2018/004', category: 'Food',
      description: 'Daily nutritious meals, emergency food relief and food bank operations across Tamil Nadu. Serving 1500+ meals per day.',
      website: 'https://annadaan.example.org', contactEmail: 'anna@ngo.trustchain.org',
      contactPhone: '+91-9876543213', address: 'RS Puram, Coimbatore, Tamil Nadu - 641002',
      location: { type: 'Point', coordinates: [76.9558, 11.0168], city: 'Coimbatore', state: 'Tamil Nadu' },
      verificationStatus: 'approved', trustScore: 95, totalReceived: 320000,
      walletAddress: '0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db',
      documents: [
        { name: '12A Certificate.pdf', url: '/uploads/ngo-docs/anna_12a.pdf' },
        { name: '80G Certificate.pdf', url: '/uploads/ngo-docs/anna_80g.pdf' },
        { name: 'FSSAI License.pdf', url: '/uploads/ngo-docs/anna_fssai.pdf' },
      ],
      proofOfWork: [
        { title: '1,500 Meals Served — Flood Relief', description: 'Emergency food relief in Coimbatore flood-affected areas. Distributor receipts submitted.', peopleHelped: 500, location: 'Coimbatore, TN', uploadedAt: new Date('2025-03-05') },
        { title: 'Monthly Food Drive — 800 Families', description: 'Monthly ration kit distribution for 800 BPL families across 4 zones.', peopleHelped: 800, location: 'Coimbatore, TN', uploadedAt: new Date('2025-02-10') },
        { title: 'School Midday Meal Program', description: 'Nutritious meals for 400 students in 3 government schools daily.', peopleHelped: 400, location: 'Coimbatore, TN', uploadedAt: new Date('2025-01-20') },
      ],
    },
    {
      user: ngoAccounts[4]._id, orgName: 'Helping Hands India',
      registrationNumber: 'NGO/MH/2024/005', category: 'Education',
      description: 'Empowering rural children with quality education and skill development programs across Maharashtra. Applied for verification.',
      website: '', contactEmail: 'helping@ngo.trustchain.org',
      contactPhone: '+91-9876543214', address: 'Nagpur, Maharashtra - 440001',
      location: { type: 'Point', coordinates: [79.0882, 21.1458], city: 'Nagpur', state: 'Maharashtra' },
      verificationStatus: 'pending', trustScore: 0, totalReceived: 0,
      documents: [
        { name: 'Registration Certificate.pdf', url: '/uploads/ngo-docs/helping_reg.pdf' },
      ],
    },
    {
      user: ngoAccounts[5]._id, orgName: 'Clean Water Initiative',
      registrationNumber: 'NGO/RJ/2024/006', category: 'Environment',
      description: 'Providing clean drinking water solutions to villages in Rajasthan through borewell and RO filtration projects.',
      website: '', contactEmail: 'water@ngo.trustchain.org',
      contactPhone: '+91-9876543215', address: 'Jaipur, Rajasthan - 302001',
      location: { type: 'Point', coordinates: [75.7873, 26.9124], city: 'Jaipur', state: 'Rajasthan' },
      verificationStatus: 'pending', trustScore: 0, totalReceived: 0,
      documents: [],
    },
  ];

  const ngos = await NGO.create(ngoData);
  console.log(`✅ Created ${ngos.length} NGO profiles`);

  // ── Create realistic donations ────────────────────────────────────────
  const approvedNGOs = ngos.filter(n => n.verificationStatus === 'approved');
  const donationsList = [];
  const categories = ['food', 'education', 'healthcare', 'infrastructure', 'other'];

  const donationRecords = [
    { donor: donors[2]._id, ngo: approvedNGOs[0]._id, amount: 5000, message: 'Great work on digital education!', status: 'completed', fraudScore: 5 },
    { donor: donors[0]._id, ngo: approvedNGOs[3]._id, amount: 2000, message: 'Keep feeding the needy', status: 'completed', fraudScore: 3 },
    { donor: donors[1]._id, ngo: approvedNGOs[1]._id, amount: 3500, message: 'Healthcare for all', status: 'completed', fraudScore: 8 },
    { donor: donors[4]._id, ngo: approvedNGOs[3]._id, amount: 10000, message: 'Flood relief donation', status: 'completed', fraudScore: 12 },
    { donor: donors[2]._id, ngo: approvedNGOs[0]._id, amount: 7500, message: 'Scholarship fund contribution', status: 'completed', fraudScore: 4 },
    { donor: donors[3]._id, ngo: approvedNGOs[2]._id, amount: 1500, message: 'Plant more trees!', status: 'completed', fraudScore: 6 },
    { donor: donors[0]._id, ngo: approvedNGOs[1]._id, amount: 2500, message: 'Medical camp support', status: 'completed', fraudScore: 7 },
    { donor: donors[5]._id, ngo: approvedNGOs[3]._id, amount: 500, message: 'Small contribution', status: 'completed', fraudScore: 2 },
    { donor: donors[4]._id, ngo: approvedNGOs[0]._id, amount: 15000, message: 'Computer lab fund', status: 'completed', fraudScore: 18 },
    { donor: donors[1]._id, ngo: approvedNGOs[2]._id, amount: 3000, message: 'Water conservation', status: 'completed', fraudScore: 5 },
    // Flagged donations (suspicious)
    { donor: donors[2]._id, ngo: approvedNGOs[2]._id, amount: 45000, message: '', status: 'completed', fraudScore: 78, flagged: true, flagReason: 'Unusually large donation — 6x donor average. Pattern analysis triggered.' },
    { donor: donors[0]._id, ngo: approvedNGOs[4] ? approvedNGOs[4]._id : approvedNGOs[0]._id, amount: 12000, message: '', status: 'completed', fraudScore: 62, flagged: true, flagReason: 'Duplicate transaction fingerprint detected within 2 hours of previous donation.' },
  ];

  // Add createdAt variation for realism
  const createdDonations = [];
  for (let i = 0; i < donationRecords.length; i++) {
    const daysAgo = Math.floor(Math.random() * 60);
    const doc = { ...donationRecords[i], createdAt: new Date(Date.now() - daysAgo * 86400000) };
    createdDonations.push(doc);
  }

  const donations = await Donation.create(createdDonations);
  console.log(`✅ Created ${donations.length} donations (${donations.filter(d=>d.flagged).length} flagged)`);

  // ── Update NGO totalReceived ──────────────────────────────────────────
  for (const ngo of approvedNGOs) {
    const total = donations.filter(d => d.ngo.toString() === ngo._id.toString() && d.status === 'completed')
      .reduce((sum, d) => sum + d.amount, 0);
    await NGO.findByIdAndUpdate(ngo._id, { totalReceived: total });
  }

  // ── Update donor totalDonated ─────────────────────────────────────────
  for (const donor of donors) {
    const total = donations.filter(d => d.donor.toString() === donor._id.toString() && d.status === 'completed')
      .reduce((sum, d) => sum + d.amount, 0);
    const count = donations.filter(d => d.donor.toString() === donor._id.toString()).length;
    await User.findByIdAndUpdate(donor._id, { totalDonated: total, donationCount: count });
  }

  // ── Create votes ──────────────────────────────────────────────────────
  const votes = await Vote.create([
    {
      ngo: approvedNGOs[3]._id,
      title: 'Emergency Flood Relief Fund',
      description: 'Urgent food and shelter for 500 families in Kanchipuram affected by recent floods. Funds will buy dry rations, tarpaulins and medicines.',
      requestedAmount: 150000,
      purpose: 'Disaster Relief',
      deadline: new Date(Date.now() + 5 * 86400000),
      status: 'active',
      approveCount: 14,
      rejectCount: 3,
    },
    {
      ngo: approvedNGOs[0]._id,
      title: 'Mobile Computer Lab — 200 Students',
      description: 'Equip a mobile computer lab with 20 laptops to serve 5 rural schools in rotation across Vellore district.',
      requestedAmount: 80000,
      purpose: 'Education',
      deadline: new Date(Date.now() + 10 * 86400000),
      status: 'active',
      approveCount: 9,
      rejectCount: 1,
    },
  ]);
  console.log(`✅ Created ${votes.length} governance votes`);

  console.log('\n🎉 Seeding complete! Summary:');
  console.log(`   Admin:   admin@trustchain.org / Admin@123456`);
  console.log(`   Donors:  ravi@donor.com, priya@donor.com, karthik@donor.com  (password: Donor@123)`);
  console.log(`   NGOs:    educare@ngo.trustchain.org / NGO@123456`);
  console.log(`   NGOs:    ${approvedNGOs.length} approved, ${ngos.length - approvedNGOs.length} pending`);
  console.log(`   Donations: ${donations.length} total`);

  await mongoose.disconnect();
  console.log('✅ Disconnected. Done!\n');
}

seed().catch(err => { console.error('❌ Seed error:', err.message); process.exit(1); });
