const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*', methods: ['GET','POST'] } });

app.set('io', io);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(rateLimit({ windowMs: 15*60*1000, max: 200 }));

// Static files — serve original frontend at root
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use(express.static(path.join(__dirname, '../frontend/public')));

// API Routes
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/users',      require('./routes/users'));
app.use('/api/ngos',       require('./routes/ngos'));
app.use('/api/donations',  require('./routes/donations'));
app.use('/api/admin',      require('./routes/admin'));
app.use('/api/voting',     require('./routes/voting'));
app.use('/api/ai',         require('./routes/ai'));
app.use('/api/blockchain', require('./routes/blockchain'));
app.use('/api/stats',      require('./routes/stats'));

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/index.html'));
});

// Socket.io
io.on('connection', socket => {
  console.log('Client connected:', socket.id);
  socket.on('join-ngo', ngoId => socket.join(`ngo-${ngoId}`));
  socket.on('join-donor', userId => socket.join(`donor-${userId}`));
  socket.on('disconnect', () => console.log('Disconnected:', socket.id));
});

// MongoDB + Start
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/trustchain')
  .then(async () => {
    console.log('✅ MongoDB Connected');
    await require('./utils/seedAdmin')();
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`🚀 TrustChain server running at http://localhost:${PORT}`);
      console.log(`   Admin: admin@trustchain.org / Admin@123456`);
    });
  })
  .catch(err => { console.error('❌ MongoDB error:', err.message); process.exit(1); });

app.use((err, req, res, next) => {
  res.status(err.statusCode||500).json({ success:false, message:err.message||'Server Error' });
});

module.exports = { app, io };
