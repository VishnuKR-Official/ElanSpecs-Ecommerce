const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const Admin = require('../../07-models/Admin');

const { comparePassword, hashPassword } = require('../../09-utils/password');
const { sendEmail } = require('../shared/emailService');

// =========================================
// ADMIN LOGIN
// =========================================

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_DURATION = 15 * 60 * 1000;

const adminLoginService = async ({ email, password }) => {
    const admin = await Admin.findOne({
        email: email.toLowerCase().trim()
    });

    if (!admin) {
        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    if (admin.status !== 'ACTIVE') {
        const error = new Error('Your admin account is inactive.');
        error.statusCode = 403;
        throw error;
    }

    if (
        admin.loginLockedUntil &&
        admin.loginLockedUntil > new Date()
    ) {
        const remainingTime = Math.ceil(
            (admin.loginLockedUntil - Date.now()) / 1000
        );

        const error = new Error(
            'Too many failed login attempts. Please try again after 15 minutes.'
        );

        error.statusCode = 429;
        error.code = 'ADMIN_LOGIN_LOCKED';
        error.retryAfterSeconds = remainingTime;

        throw error;
    }

    if (
        admin.loginLockedUntil &&
        admin.loginLockedUntil <= new Date()
    ) {
        admin.loginFailedAttempts = 0;
        admin.loginLockedUntil = null;
    }

    const isPasswordValid = await comparePassword(
        password,
        admin.passwordHash
    );

    if (!isPasswordValid) {
        const updatedAdmin = await Admin.findOneAndUpdate(
            { _id: admin._id },
            {
                $inc: { loginFailedAttempts: 1 }
            },
            { new: true }
        );

        if (updatedAdmin.loginFailedAttempts >= MAX_LOGIN_ATTEMPTS) {
            const lockUntil = new Date(
                Date.now() + LOGIN_LOCK_DURATION
            );

            await Admin.updateOne(
                { _id: admin._id },
                { $set: { loginLockedUntil: lockUntil } }
            );
        }

        admin.loginFailedAttempts = updatedAdmin.loginFailedAttempts;

        const error = new Error(
            admin.loginFailedAttempts >= MAX_LOGIN_ATTEMPTS
                ? 'Too many failed login attempts. Please try again after 15 minutes.'
                : 'Invalid email or password.'
        );

        error.statusCode =
            admin.loginFailedAttempts >= MAX_LOGIN_ATTEMPTS
                ? 429
                : 401;

        if (error.statusCode === 429) {
            error.code = 'ADMIN_LOGIN_LOCKED';
            error.retryAfterSeconds = 15 * 60;
        }

        throw error;
    }

    await Admin.updateOne(
        { _id: admin._id },
        {
            $set: {
                loginFailedAttempts: 0,
                loginLockedUntil: null,
                lastLoginAt: new Date()
            }
        }
    );

    const token = jwt.sign(
        {
            adminId: admin._id,
            role: admin.role,
            tokenVersion: admin.tokenVersion
        },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    );

    return {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        token
    };
};

// =========================================
// ADMIN LOGOUT
// =========================================

const adminLogoutService = async (adminId) => {
    const admin = await Admin.findByIdAndUpdate(
        adminId,
        {
            $set: {
                lastLogoutAt: new Date()
            },
            $inc: {
                tokenVersion: 1
            }
        },
        { new: true }
    );

    if (!admin) {
        const error = new Error('Admin account not found.');
        error.statusCode = 404;
        throw error;
    }

    return true;
};

// =========================================
// ADMIN PASSWORD RESET OTP
// =========================================

const OTP_EXPIRY_MINUTES = 10;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_RESEND_COUNT = 5;

const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

const hashOTP = (otp) => {
    return crypto.createHash('sha256')
        .update(otp)
        .digest('hex');
};

const requestAdminPasswordResetOtp = async (email) => {
    const normalizedEmail = email.trim().toLowerCase();

    const admin = await Admin.findOne({
        email: normalizedEmail,
        status: 'ACTIVE'
    });

    if (!admin) {
        return {
            success: true,
            message: 'If an account exists, a recovery OTP has been sent.',
            expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
            resendAfterSeconds: RESEND_COOLDOWN_SECONDS
        };
    }

    const reset = admin.passwordReset || {};
    const now = new Date();

    const hasActiveOtp =
        reset.otpHash &&
        reset.otpExpiresAt &&
        reset.otpExpiresAt > now;

    if (reset.lockedUntil && reset.lockedUntil > now) {
        const error = new Error('Too many attempts. Please try again later.');
        error.statusCode = 429;
        throw error;
    }

    if (
        hasActiveOtp &&
        reset.resendAvailableAt &&
        reset.resendAvailableAt > now
    ) {
        const error = new Error('Please wait before requesting another OTP.');
        error.statusCode = 429;
        error.retryAfterSeconds = Math.ceil(
            (reset.resendAvailableAt - now) / 1000
        );
        throw error;
    }

    if (hasActiveOtp && reset.resendCount >= MAX_RESEND_COUNT) {
        const error = new Error('Maximum OTP resend limit reached.');
        error.statusCode = 429;
        throw error;
    }

    const otp = generateOTP();

    admin.passwordReset = {
        otpHash: hashOTP(otp),
        otpExpiresAt: new Date(
            now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000
        ),
        resendAvailableAt: new Date(
            now.getTime() + RESEND_COOLDOWN_SECONDS * 1000
        ),
        resendCount: hasActiveOtp ? reset.resendCount + 1 : 1,
        failedAttempts: 0,
        lockedUntil: null,
        resetTokenHash: null,
        resetTokenExpiresAt: null
    };

    await admin.save();

    try {
        await sendEmail({
            to: admin.email,
            subject: 'ÉLAN Admin Password Recovery',
            text: `Your admin recovery OTP is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
            html: `
                <h2>ÉLAN SPECS — Admin Security</h2>
                <p>Your password recovery verification code is:</p>
                <h1>${otp}</h1>
                <p>This code expires in 10 minutes.</p>
                <p>If you did not request this, please ignore this email.</p>
            `
        });
    } catch (error) {
        admin.passwordReset = {
            otpHash: null,
            otpExpiresAt: null,
            resendAvailableAt: null,
            resendCount: 0,
            failedAttempts: 0,
            lockedUntil: null,
            resetTokenHash: null,
            resetTokenExpiresAt: null
        };

        await admin.save();

        const emailError = new Error(
            'Unable to send recovery OTP. Please try again.'
        );

        emailError.statusCode = 500;
        throw emailError;
    }

    return {
        success: true,
        message: 'If an account exists, a recovery OTP has been sent.',
        expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
        resendAfterSeconds: RESEND_COOLDOWN_SECONDS
    };
};

// =========================================
// VERIFY ADMIN PASSWORD RESET OTP
// =========================================

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;
const RESET_TOKEN_EXPIRY_MINUTES = 10;

const hashValue = (value) => {
    return crypto.createHash('sha256')
        .update(value)
        .digest('hex');
};

const verifyAdminPasswordResetOtp = async (email, otp) => {
    const normalizedEmail = email.trim().toLowerCase();

    const admin = await Admin.findOne({
        email: normalizedEmail,
        status: 'ACTIVE'
    });

    const invalidError = new Error('Invalid or expired OTP.');
    invalidError.statusCode = 400;

    if (!admin) {
        throw invalidError;
    }

    const reset = admin.passwordReset;

    if (!reset || !reset.otpHash) {
        throw invalidError;
    }

    const now = new Date();

    if (reset.lockedUntil && reset.lockedUntil > now) {
        const error = new Error(
            'Too many attempts. Please try again later.'
        );
        error.statusCode = 429;
        throw error;
    }

    if (!reset.otpExpiresAt || reset.otpExpiresAt <= now) {
        throw invalidError;
    }

    const submittedHash = hashValue(otp);

    const storedBuffer = Buffer.from(reset.otpHash, 'hex');
    const submittedBuffer = Buffer.from(submittedHash, 'hex');

    const isValid =
        storedBuffer.length === submittedBuffer.length &&
        crypto.timingSafeEqual(storedBuffer, submittedBuffer);

    if (!isValid) {
        reset.failedAttempts = (reset.failedAttempts || 0) + 1;

        if (reset.failedAttempts >= MAX_FAILED_ATTEMPTS) {
            reset.lockedUntil = new Date(
                now.getTime() + LOCK_DURATION_MINUTES * 60 * 1000
            );
        }

        await admin.save();

        const error = new Error(
            reset.failedAttempts >= MAX_FAILED_ATTEMPTS
                ? 'Too many incorrect attempts. Try again after 15 minutes.'
                : 'Invalid OTP.'
        );

        error.statusCode =
            reset.failedAttempts >= MAX_FAILED_ATTEMPTS ? 429 : 400;

        throw error;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    reset.otpHash = null;
    reset.otpExpiresAt = null;
    reset.resendAvailableAt = null;

    reset.resetTokenHash = hashValue(resetToken);

    reset.resetTokenExpiresAt = new Date(
        now.getTime() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000
    );

    reset.failedAttempts = 0;
    reset.lockedUntil = null;

    await admin.save();

    return {
        success: true,
        message: 'OTP verified successfully.',
        resetToken,
        securityQuestion: admin.securityQuestion
    };
};

// =========================================
// VERIFY ADMIN SECURITY ANSWER
// =========================================

const hashToken = (token) => {
    return crypto.createHash('sha256')
        .update(token)
        .digest('hex');
};

const verifyAdminSecurityAnswer = async (
    email,
    recoveryToken,
    answer
) => {
    const normalizedEmail = email.trim().toLowerCase();

    if (
        typeof recoveryToken !== 'string' ||
        !/^[a-f0-9]{64}$/i.test(recoveryToken)
    ) {
        const error = new Error('Invalid or expired recovery session.');
        error.statusCode = 400;
        throw error;
    }

    const admin = await Admin.findOne({
        email: normalizedEmail,
        status: 'ACTIVE',
        'passwordReset.resetTokenHash': hashToken(recoveryToken),
        'passwordReset.resetTokenExpiresAt': { $gt: new Date() }
    });

    const invalidError = new Error(
        'Unable to verify your recovery details.'
    );
    invalidError.statusCode = 400;

    if (!admin || !admin.securityAnswerHash || !admin.securityQuestion) {
        throw invalidError;
    }

    const now = new Date();

    if (
        admin.securityAnswerLockedUntil &&
        admin.securityAnswerLockedUntil > now
    ) {
        const error = new Error(
            'Too many incorrect attempts. Try again after 15 minutes.'
        );
        error.statusCode = 429;
        error.securityQuestion = admin.securityQuestion;
        throw error;
    }

    if (
        typeof answer !== 'string' ||
        !answer.trim()
    ) {
        throw invalidError;
    }

    const normalizedAnswer = answer.trim().toLowerCase();

    const isValid = await comparePassword(
        normalizedAnswer,
        admin.securityAnswerHash
    );

    if (!isValid) {
        admin.securityAnswerFailedAttempts =
            (admin.securityAnswerFailedAttempts || 0) + 1;

        if (
            admin.securityAnswerFailedAttempts >= MAX_FAILED_ATTEMPTS
        ) {
            admin.securityAnswerLockedUntil = new Date(
                now.getTime() + LOCK_DURATION_MINUTES * 60 * 1000
            );
        }

        await admin.save();

        const error = new Error(
            admin.securityAnswerFailedAttempts >= MAX_FAILED_ATTEMPTS
                ? 'Too many incorrect attempts. Try again after 15 minutes.'
                : 'Incorrect security answer.'
        );

        error.statusCode =
            admin.securityAnswerFailedAttempts >= MAX_FAILED_ATTEMPTS
                ? 429
                : 400;

        error.securityQuestion = admin.securityQuestion;
        throw error;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    admin.passwordReset.resetTokenHash = hashToken(resetToken);

    admin.passwordReset.resetTokenExpiresAt = new Date(
        now.getTime() + 10 * 60 * 1000
    );

    admin.securityAnswerFailedAttempts = 0;
    admin.securityAnswerLockedUntil = null;

    await admin.save();

    return {
        success: true,
        message: 'Security answer verified successfully.',
        resetToken
    };
};

// =========================================
// RESET ADMIN PASSWORD
// =========================================

const resetAdminPassword = async (resetToken, newPassword) => {
    if (
        typeof resetToken !== 'string' ||
        !/^[a-f0-9]{64}$/i.test(resetToken)
    ) {
        const error = new Error('Invalid or expired password reset session.');
        error.statusCode = 400;
        throw error;
    }

    const submittedTokenHash = hashToken(resetToken);

    const admin = await Admin.findOne({
        status: 'ACTIVE',
        'passwordReset.resetTokenHash': submittedTokenHash,
        'passwordReset.resetTokenExpiresAt': {
            $gt: new Date()
        }
    });

    if (!admin) {
        const error = new Error('Invalid or expired password reset session.');
        error.statusCode = 400;
        throw error;
    }

    admin.passwordHash = await hashPassword(newPassword);

    admin.passwordReset = {
        otpHash: null,
        otpExpiresAt: null,
        resendAvailableAt: null,
        resendCount: 0,
        failedAttempts: 0,
        lockedUntil: null,
        resetTokenHash: null,
        resetTokenExpiresAt: null
    };

    await admin.save();

    return {
        success: true,
        message: 'Password reset successfully. Please sign in again.'
    };
};

// =========================================
// EXPORTS
// =========================================

module.exports = {
    adminLoginService,
    adminLogoutService,
    requestAdminPasswordResetOtp,
    verifyAdminPasswordResetOtp,
    verifyAdminSecurityAnswer,
    resetAdminPassword
};