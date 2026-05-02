const jwt  = require('jsonwebtoken');
const User = require('../models/User');

// ── Helper: sign token ─────────────────────────────────────────────────────
const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

// ── Helper: send token response ────────────────────────────────────────────
const sendTokenResponse = (user, statusCode, res) => {
  const token = signToken(user._id);

  // Strip password from response object
  const userData = {
    _id:       user._id,
    name:      user.name,
    email:     user.email,
    role:      user.role,
    isActive:  user.isActive,
    createdAt: user.createdAt,
  };

  res.status(statusCode).json({
    success: true,
    token,
    user: userData,
  });
};

// ── @route  POST /api/auth/register ───────────────────────────────────────
// ── @access Public (first admin) / Admin only in production
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Check duplicate email
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered.',
      });
    }

    const user = await User.create({ name, email, password, role });
    sendTokenResponse(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// ── @route  POST /api/auth/login ──────────────────────────────────────────
// ── @access Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Explicit check — gives clear error messages
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    // Fetch user WITH password (select: false on schema)
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account deactivated. Contact admin.',
      });
    }

    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// ── @route  GET /api/auth/me ──────────────────────────────────────────────
// ── @access Private
const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,     // already attached by protect middleware
  });
};

// ── @route  GET /api/auth/users ───────────────────────────────────────────
// ── @access Private / Admin only
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (err) {
    next(err);
  }
};

// ── @route  PATCH /api/auth/users/:id/deactivate ──────────────────────────
// ── @access Private / Admin only
const deactivateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, getAllUsers, deactivateUser };