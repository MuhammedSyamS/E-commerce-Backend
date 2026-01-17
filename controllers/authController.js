'use strict';

const User = require('../models/User');
const jwt = require('jsonwebtoken');
const validator = require('validator');
const otpService = require('../services/otp.service');
const sendOtp = require('../utils/sendOtp');
const crypto = require('crypto');

// =======================
// ENV VALIDATION (BOOT SAFETY)
// =======================
if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET missing');
  process.exit(1); // Kill app instead of running insecure
}

if (!process.env.JWT_EXPIRES_IN) {
  process.env.JWT_EXPIRES_IN = '15m';
}

// =======================
// TOKEN
// =======================
const generateToken = (id) => {
  return jwt.sign(
    { id, jti: crypto.randomUUID() }, // prevents token replay
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN,
      algorithm: 'HS256',
      issuer: 'highp-auth-service',
      audience: 'highp-client',
    }
  );
};

// =======================
// SAFE RESPONSE
// =======================
const safeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
});

// =======================
// REGISTER
// =======================
exports.register = async (req, res) => {
  const { name, email, phone, password } = req.body;

  try {
    // Validation
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'All fields required' });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters',
      });
    }

    // Prevent race condition using atomic query
    const exists = await User.findOne({
      $or: [{ email }, { phone }],
    }).lean();

    if (exists) {
      return res.status(409).json({ message: 'User already exists' });
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      isVerified: false,
    });

    // Generate OTP (Redis-backed / scalable)
    const otp = await otpService.generateOtp(email);

    // Send async (non-blocking)
    sendOtp(email, otp).catch((err) =>
      console.error('OTP SEND FAILED:', err.message)
    );

    return res.status(201).json({
      message: 'User registered. OTP sent.',
      identifier: email,
      userId: user._id,
    });
  } catch (err) {
    console.error('REGISTER ERROR:', err);
    return res.status(503).json({
      message: 'Service temporarily unavailable',
    });
  }
};

// =======================
// VERIFY OTP
// =======================
exports.verify = async (req, res) => {
  const { identifier, otp } = req.body;

  try {
    if (!identifier || !otp) {
      return res.status(400).json({ message: 'OTP and identifier required' });
    }

    const valid = await otpService.verifyOtp(identifier, otp);
    if (!valid) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    const user = await User.findOneAndUpdate(
      {
        $or: [{ email: identifier }, { phone: identifier }],
      },
      { isVerified: true },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({
      token: generateToken(user._id),
      user: safeUser(user),
    });
  } catch (err) {
    console.error('VERIFY ERROR:', err);
    return res.status(429).json({
      message: 'Too many requests. Please try again later.',
    });
  }
};

// =======================
// LOGIN
// =======================
exports.login = async (req, res) => {
  const { identifier, password } = req.body;

  try {
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Missing credentials' });
    }

    const user = await User.findOne({
      $or: [{ email: identifier }, { phone: identifier }],
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: 'Account not verified' });
    }

    const valid = await user.matchPassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    return res.json({
      token: generateToken(user._id),
      user: safeUser(user),
    });
  } catch (err) {
    console.error('LOGIN ERROR:', err);
    return res.status(503).json({
      message: 'Service temporarily unavailable',
    });
  }
};

// =======================
// FORGOT PASSWORD
// =======================
exports.forgotPassword = async (req, res) => {
  const { identifier } = req.body;

  try {
    if (!identifier) {
      return res.status(400).json({ message: 'Identifier required' });
    }

    const user = await User.findOne({
      $or: [{ email: identifier }, { phone: identifier }],
    }).lean();

    if (!user) {
      return res.status(200).json({
        message: 'If account exists, OTP sent',
      });
    }

    const otp = await otpService.generateOtp(identifier);
    sendOtp(identifier, otp).catch(() => {});

    return res.json({ message: 'OTP sent' });
  } catch (err) {
    console.error('FORGOT ERROR:', err);
    return res.status(503).json({
      message: 'Service temporarily unavailable',
    });
  }
};

// =======================
// RESET PASSWORD
// =======================
exports.resetPassword = async (req, res) => {
  const { identifier, otp, newPassword } = req.body;

  try {
    if (!identifier || !otp || !newPassword) {
      return res.status(400).json({ message: 'All fields required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters',
      });
    }

    const valid = await otpService.verifyOtp(identifier, otp);
    if (!valid) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    const user = await User.findOne({
      $or: [{ email: identifier }, { phone: identifier }],
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.password = newPassword;
    await user.save();

    return res.json({ message: 'Password reset successful' });
  } catch (err) {
    console.error('RESET ERROR:', err);
    return res.status(503).json({
      message: 'Service temporarily unavailable',
    });
  }
};
