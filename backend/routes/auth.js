const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const router = express.Router();

// Input validation middleware
const validateSignupInput = (req, res, next) => {
  const { email, password, fullName, phoneNumber, role } = req.body;
  if (!email || !password || !fullName || !phoneNumber || !role) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (role === 'serviceProvider' && (!req.body.profession || !req.body.skills)) {
    return res.status(400).json({ error: 'Profession and skills are required for service providers' });
  }
  next();
};

const validateLoginInput = (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  next();
};

// Signup Endpoint
router.post('/signup', validateSignupInput, async (req, res) => {
  try {
    const { email, password, fullName, phoneNumber, role, profession, skills } = req.body;

    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user
    user = new User({
      email,
      password: hashedPassword,
      fullName,
      phoneNumber,
      role,
      createdAt: new Date(),
      ...(role === 'serviceProvider' && {
        profession,
        skills: skills.split(',').map(s => s.trim())
      })
    });
    await user.save();

    // Generate JWT
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(201).json({
      token,
      role: user.role,
      email: user.email,
      fullName: user.fullName,
      phoneNumber: user.phoneNumber,
      ...(role === 'serviceProvider' && { profession: user.profession, skills: user.skills })
    });
  } catch (err) {
    console.error('Signup error:', err.message);
    res.status(400).json({ error: err.message || 'Registration failed' });
  }
});

// Login Endpoint
router.post('/login', validateLoginInput, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({
      token,
      role: user.role,
      email: user.email,
      fullName: user.fullName,
      phoneNumber: user.phoneNumber,
      ...(user.role === 'serviceProvider' && { profession: user.profession, skills: user.skills })
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(401).json({ error: 'Authentication failed' });
  }
});

// Add this to your auth.js routes
router.get('/verify', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      role: user.role,
      email: user.email,
      fullName: user.fullName,
      phoneNumber: user.phoneNumber,
      ...(user.role === 'serviceProvider' && {
        profession: user.profession,
        skills: user.skills
      })
    });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;