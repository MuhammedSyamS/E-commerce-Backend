const crypto = require('crypto');
const redis = require('../config/redis');

const OTP_TTL = 600; // 10 minutes
const MAX_ATTEMPTS = 5;

const hashOtp = (otp) =>
  crypto.createHash('sha256').update(otp).digest('hex');

exports.generateOtp = async (identifier) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const hashed = hashOtp(otp);

  await redis.setex(`otp:${identifier}`, OTP_TTL, hashed);
  await redis.setex(`otp_attempts:${identifier}`, OTP_TTL, 0);

  return otp;
};

exports.verifyOtp = async (identifier, otp) => {
  const key = `otp:${identifier}`;
  const attemptsKey = `otp_attempts:${identifier}`;

  const attempts = parseInt((await redis.get(attemptsKey)) || 0, 10);

  if (attempts >= MAX_ATTEMPTS) {
    throw new Error('Too many OTP attempts. Try again later.');
  }

  const storedHash = await redis.get(key);
  if (!storedHash) return false;

  const incomingHash = hashOtp(otp);

  if (storedHash !== incomingHash) {
    await redis.incr(attemptsKey);
    return false;
  }

  await redis.del(key);
  await redis.del(attemptsKey);
  return true;
};
