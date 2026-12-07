const crypto = require('crypto');
const { sendEmail } = require('../shared/emailService');

const generateAndSendOTP = async (user) => {
    const now = new Date();
    const currentOTP = user.otp || {};

    const isResend = Boolean(currentOTP.codeHash);

    if (currentOTP.lockedUntil && currentOTP.lockedUntil > now) {
        const error = new Error('Too many incorrect attempts. Try again later.');
        error.statusCode = 429;
        throw error;
    }

    if (isResend) {
        if (currentOTP.resendAvailableAt &&
            currentOTP.resendAvailableAt > now) {
            const error = new Error('Please wait before requesting another OTP.');
            error.statusCode = 429;
            throw error;
        }

        if (currentOTP.resendCount >= 5) {
            const error = new Error('Maximum OTP resend attempts reached.');
            error.statusCode = 429;
            throw error;
        }
    }

    const otp = crypto.randomInt(100000, 1000000).toString();

    const codeHash = crypto
        .createHash('sha256')
        .update(otp)
        .digest('hex');

    user.otp = {
        codeHash,
        expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
        resendAvailableAt: new Date(now.getTime() + 60 * 1000),
        resendCount: isResend ? currentOTP.resendCount + 1 : 0,
        failedAttempts: 0,
        lockedUntil: null
    };

    // Save OTP before attempting email delivery.
    await user.save();

    await sendEmail({
        to: user.email,
        subject: 'Verify your ELAN account',
        text: `Your ELAN verification OTP is ${otp}. It expires in 10 minutes.`,
        html: `
            <h2>Welcome to ELAN!</h2>
            <p>Your email verification code is:</p>
            <h1>${otp}</h1>
            <p>This code expires in 10 minutes.</p>
            <p>If you did not create an ELAN account, please ignore this email.</p>
        `
    });

    return true;
};

module.exports = { generateAndSendOTP };
