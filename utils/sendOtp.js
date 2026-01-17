'use strict';

const nodemailer = require('nodemailer');
const validator = require('validator');

// =======================
// ENV VALIDATION
// =======================
if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.error('FATAL: EMAIL_USER or EMAIL_PASS missing');
  process.exit(1); // stop app if email creds missing
}

// =======================
// Email transporter
// =======================
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com', // for Gmail
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// =======================
// Main sendOtp function
// =======================
const sendOtp = async (email, otp) => {
  if (!validator.isEmail(email)) {
    throw new Error('Invalid email address for OTP');
  }

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Your OTP Code',
      text: `Your OTP is: ${otp}\nIt will expire in 10 minutes.`,
    });

    console.log(`✅ OTP sent to email: ${email}`);
  } catch (err) {
    console.error('OTP SEND FAILED:', err.message);
    throw err;
  }
};

module.exports = sendOtp;
