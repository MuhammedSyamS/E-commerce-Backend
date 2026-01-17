// In a real app, integrate Twilio/SendGrid here
const sendOtp = async (identifier, code) => {
    console.log('================================================');
    console.log(`[OTP SERVICE] Sending OTP to ${identifier}`);
    console.log(`[OTP CODE]    ${code}`);
    console.log('================================================');
    return true;
};

module.exports = sendOtp;
