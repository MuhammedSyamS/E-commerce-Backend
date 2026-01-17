const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');

// Register user
router.post('/register', authController.register);

// Verify OTP
router.post('/verify-otp', authController.verify);

// Login
router.post('/login', authController.login);

// Forgot password
router.post('/forgot-password', authController.forgotPassword);

// Reset password
router.post('/reset-password', authController.resetPassword);

module.exports = router;
