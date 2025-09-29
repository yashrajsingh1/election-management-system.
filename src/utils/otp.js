// Generate 6-digit OTP
export function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// Simulate sending OTP (in production, integrate with SMS service like Twilio)
export async function sendOTP(mobile, otp) {
    console.log(`📱 Sending OTP to ${mobile}: ${otp}`);
    
    // In production, you would integrate with an SMS service:
    // const twilio = require('twilio');
    // const client = twilio(accountSid, authToken);
    // 
    // return client.messages.create({
    //     body: `Your BLP Election Portal OTP is: ${otp}. Valid for 10 minutes.`,
    //     from: '+1234567890',
    //     to: mobile
    // });
    
    // For development, just log the OTP
    return Promise.resolve({
        success: true,
        message: `OTP ${otp} sent to ${mobile}`
    });
}

// Validate OTP format
export function isValidOTP(otp) {
    return /^\d{6}$/.test(otp);
}
