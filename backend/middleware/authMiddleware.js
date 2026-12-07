const jwt = require('jsonwebtoken');
const User = require('../models/User');

function normalizePhone(raw) {
  if (!raw) return '';
  let digits = String(raw).replace(/[^\d+]/g, '');
  if (digits.startsWith('+92')) {
    digits = '0' + digits.slice(3);
  } else if (digits.startsWith('92') && digits.length === 12) {
    digits = '0' + digits.slice(2);
  } else if (digits.startsWith('3') && digits.length === 10) {
    digits = '0' + digits;
  }
  return digits;
}

function serializeUser(userDoc) {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  delete obj.resetOtpCode;
  delete obj.resetOtpExpiresAt;
  if (obj.role === 'user') obj.role = 'client';
  if (obj.role === 'serviceProvider') obj.role = 'laborer';
  return obj;
}

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists' });
    }
    if (user.accountStatus === 'suspended') {
      return res.status(403).json({ error: 'Account is currently suspended' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) req.user = user;
    }
  } catch (_err) {
    // proceed unauthenticated
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.normalizedRole() !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
  next();
}

module.exports = {
  normalizePhone,
  serializeUser,
  requireAuth,
  optionalAuth,
  requireAdmin
};
