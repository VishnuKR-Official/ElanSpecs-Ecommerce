
const crypto = require('crypto');
const User = require('../../07-models/User');
const { sendEmail } = require('../shared/emailService');

const OTP_EXPIRY_MINUTES = 10;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_RESEND_COUNT = 5;

const generatePasswordResetOtp = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

const hashOtp = (otp) => {
    return crypto.createHash('sha256').update(otp).digest('hex');
};

const requestPasswordResetOtp = async (email) => {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
        email: normalizedEmail,
        status: 'ACTIVE'
    });

    // Do not reveal whether an email is registered.
    if (!user) {
        return {
            success: true,
            message: 'If an account exists, a password reset OTP has been sent.'
        };
    }

    const resetOtp = user.passwordResetOtp || {};
    const now = new Date();

    // Check whether the previous OTP is still active.
    const hasActiveOtp =
        resetOtp.codeHash &&
        resetOtp.expiresAt &&
        resetOtp.expiresAt > now;

    // Check account lock.
    if (resetOtp.lockedUntil && resetOtp.lockedUntil > now) {
        const error = new Error('Too many attempts. Please try again later.');
        error.statusCode = 429;
        throw error;
    }

    // Enforce resend cooldown only while an OTP is active.
    if (
        hasActiveOtp &&
        resetOtp.resendAvailableAt &&
        resetOtp.resendAvailableAt > now
    ) {
        const error = new Error('Please wait before requesting another OTP.');
        error.statusCode = 429;
        throw error;
    }

    // Enforce maximum resend count for the active OTP session.
    if (hasActiveOtp && resetOtp.resendCount >= MAX_RESEND_COUNT) {
        const error = new Error('Maximum OTP resend limit reached.');
        error.statusCode = 429;
        throw error;
    }

    // Start a fresh resend count after OTP expiry.
    const nextResendCount = hasActiveOtp
        ? resetOtp.resendCount + 1
        : 1;

    const otp = generatePasswordResetOtp();

    // Save OTP details before sending the email.
    user.passwordResetOtp = {
        codeHash: hashOtp(otp),
        expiresAt: new Date(
            Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
        ),
        resendAvailableAt: new Date(
            Date.now() + RESEND_COOLDOWN_SECONDS * 1000
        ),
        resendCount: nextResendCount,
        failedAttempts: 0,
        lockedUntil: null,
        resetTokenHash: null,
        resetTokenExpiresAt: null
    };

    await user.save();

    // Send OTP email.
    try {
        await sendEmail({
            to: user.email,
            subject: 'Reset your ELAN password',
            text: `Your ELAN password reset OTP is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`
        });
    } catch (error) {
        // Clear OTP details if email delivery fails.
        user.passwordResetOtp = {
            codeHash: null,
            expiresAt: null,
            resendAvailableAt: null,
            resendCount: 0,
            failedAttempts: 0,
            lockedUntil: null,
            resetTokenHash: null,
            resetTokenExpiresAt: null
        };

        await user.save();

        const emailError = new Error(
            'Unable to send OTP email. Please try again.'
        );
        emailError.statusCode = 500;
        throw emailError;
    }

    return {
        success: true,
        message: 'If an account exists, a password reset OTP has been sent.'
    };
};

module.exports = {
    requestPasswordResetOtp
};
