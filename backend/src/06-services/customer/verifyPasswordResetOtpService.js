
const crypto = require('crypto');
const User = require('../../07-models/User');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;
const RESET_TOKEN_EXPIRY_MINUTES = 10;

const hashValue = (value) => {
    return crypto.createHash('sha256').update(value).digest('hex');
};

const verifyPasswordResetOtp = async (email, otp) => {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
        email: normalizedEmail,
        status: 'ACTIVE'
    });

    if (!user) {
        const error = new Error('Invalid or expired OTP.');
        error.statusCode = 400;
        throw error;
    }

    const resetOtp = user.passwordResetOtp;

    if (!resetOtp || !resetOtp.codeHash) {
        const error = new Error('Invalid or expired OTP.');
        error.statusCode = 400;
        throw error;
    }

    const now = new Date();

    // Check account lock.
    if (resetOtp.lockedUntil && resetOtp.lockedUntil > now) {
        const error = new Error('Too many attempts. Please try again later.');
        error.statusCode = 429;
        throw error;
    }

    // Check OTP expiry.
    if (!resetOtp.expiresAt || resetOtp.expiresAt <= now) {
        const error = new Error('OTP has expired. Please request a new OTP.');
        error.statusCode = 400;
        throw error;
    }

    // Compare OTP hashes securely.
    const submittedHash = hashValue(otp);

    const storedHashBuffer = Buffer.from(resetOtp.codeHash, 'hex');
    const submittedHashBuffer = Buffer.from(submittedHash, 'hex');

    const isValid =
        storedHashBuffer.length === submittedHashBuffer.length &&
        crypto.timingSafeEqual(
            storedHashBuffer,
            submittedHashBuffer
        );

    // Handle incorrect OTP.
    if (!isValid) {
        resetOtp.failedAttempts = (resetOtp.failedAttempts || 0) + 1;

        if (resetOtp.failedAttempts >= MAX_FAILED_ATTEMPTS) {
            resetOtp.lockedUntil = new Date(
                Date.now() + LOCK_DURATION_MINUTES * 60 * 1000
            );
        }

        await user.save();

        const error = new Error(
            resetOtp.failedAttempts >= MAX_FAILED_ATTEMPTS
                ? 'Too many incorrect attempts. Try again after 15 minutes.'
                : 'Invalid OTP.'
        );

        error.statusCode = resetOtp.failedAttempts >= MAX_FAILED_ATTEMPTS
            ? 429
            : 400;

        throw error;
    }

    // Generate a secure one-time reset token.
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Invalidate OTP immediately after successful verification.
    resetOtp.codeHash = null;
    resetOtp.expiresAt = null;
    resetOtp.resendAvailableAt = null;
    resetOtp.resetTokenHash = hashValue(resetToken);
    resetOtp.resetTokenExpiresAt = new Date(
        Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000
    );
    resetOtp.failedAttempts = 0;
    resetOtp.lockedUntil = null;

    await user.save();

    return {
        success: true,
        message: 'OTP verified successfully.',
        resetToken
    };
};

module.exports = {
    verifyPasswordResetOtp
};
