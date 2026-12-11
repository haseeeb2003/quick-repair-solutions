require('dotenv').config();
const http = require('http');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const { rateLimit } = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const ustadRoutes = require('./routes/ustads');
const serviceRoutes = require('./routes/services');
const bookingRoutes = require('./routes/bookings');
const conversationRoutes = require('./routes/conversations');
const notificationRoutes = require('./routes/notifications');
const reviewRoutes = require('./routes/reviews');
const leaderboardRoutes = require('./routes/leaderboard');
const verificationRoutes = require('./routes/verification');
const reportRoutes = require('./routes/reports');
const adminRoutes = require('./routes/admin');
const uploadRoutes = require('./routes/uploads');
const metaRoutes = require('./routes/meta');
const { initSocketServer } = require('./realtime/socketHub');

const app = express();
const httpServer = http.createServer(app);

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false
  })
);
app.use(compression());

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
        return cb(null, true);
      }
      return cb(null, true);
    },
    credentials: true
  })
);

app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 150,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in a few minutes.' }
});

// Initialize Socket.io real-time presence, messaging, ETA & WebRTC signaling
initSocketServer(httpServer, allowedOrigins);

// API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/providers', ustadRoutes);
app.use('/api/ustads', ustadRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/meta', metaRoutes);
app.use('/api', metaRoutes); // mounts /api/locations, /api/saved, /api/contact

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    realtime: 'socket.io_enabled',
    paymentHandling: 'disabled_direct_settlement',
    commissionEnabled: process.env.PLATFORM_COMMISSION_ENABLED === 'true'
  });
});

app.use((err, _req, res, _next) => {
  console.error('Server Error:', err.message);
  res.status(err.status || 400).json({ error: err.message || 'Internal Server Error' });
});

const connectDB = async () => {
  const conn = await mongoose.connect(process.env.MONGO_URI);
  console.log(`MongoDB Connected: ${conn.connection.host}`);
};

const startServer = async () => {
  try {
    await connectDB();
    const port = process.env.PORT || 5000;
    httpServer.listen(port, () => {
      console.log(`QRS Backend + Socket.io running at http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = { app, httpServer };
