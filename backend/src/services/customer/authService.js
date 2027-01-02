const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

const User = require('../../models/User');
const { hashPassword, comparePassword } = require('../../utils/password');
const { sendEmail, sendOtpEmail } = require('../shared/emailService');
const { issueReferralRewards } = require('./referralService');
const {
    USER_STATUS,
    ERROR_CODES,
    OTP_CONFIG,
    TOKEN_CONFIG,
    REGEX,
    MS
} = require('../../constants');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// =========================================
// SHARED HELPERS
// =========================================

const createHttpError = (message, statusCode, code) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    if (code) error.code = code;
    return error;
};

const generateOtp = () => {
    return crypto.randomInt(OTP_CONFIG.MIN_VALUE, OTP_CONFIG.MAX_VALUE).toString();
};

const hashValue = (value) => {
    return crypto.createHash('sha256').update(value).digest('hex');
};

const isHashMatch = (submittedValue, storedHash) => {
    const submittedHashBuffer = Buffer.from(hashValue(submittedValue), 'hex');
    const storedHashBuffer = Buffer.from(storedHash, 'hex');

    return (
        storedHashBuffer.length === submittedHashBuffer.length &&
        crypto.timingSafeEqual(storedHashBuffer, submittedHashBuffer)
    );
};

const createCustomerJwt = (user) => {
    return jwt.sign(
        {
            userId: user._id,
            tokenVersion: user.tokenVersion
        },
        process.env.JWT_SECRET,
        { expiresIn: TOKEN_CONFIG.CUSTOMER_EXPIRES_IN }
    );
};

const assertAccountActive = (user, inactiveMessage) => {
    if (user.status === USER_STATUS.BLOCKED) {
        throw createHttpError(
            'Your account has been blocked by the administrator. Please contact customer support for assistance.',
            403,
            ERROR_CODES.ACCOUNT_BLOCKED
        );
    }

    if (user.status === USER_STATUS.DEACTIVATED) {
        throw createHttpError(
            'Your account has been deactivated. Please contact customer support if you need to reactivate it.',
            403,
            ERROR_CODES.ACCOUNT_DEACTIVATED
        );
    }

    if (user.status !== USER_STATUS.ACTIVE) {
        throw createHttpError(
            inactiveMessage,
            403,
            ERROR_CODES.ACCOUNT_NOT_ACTIVE
        );
    }
};

const retryReferralRewards = async (user, logPrefix) => {
    if (!user.referredBy || user.referralRewardsIssuedAt) {
        return false;
    }

    try {
        await issueReferralRewards(user._id);
        return false;
    } catch (error) {
        console.error(`${logPrefix}:`, error.message);
        return true;
    }
};

const createEmptyPasswordResetOtp = () => ({
    codeHash: null,
    expiresAt: null,
    resendAvailableAt: null,
    resendCount: 0,
    failedAttempts: 0,
    lockedUntil: null,
    resetTokenHash: null,
    resetTokenExpiresAt: null
});

const verifyGoogleCredential = async (credential, invalidCredentialMessage) => {
    if (!process.env.GOOGLE_CLIENT_ID) {
        throw createHttpError('Google Sign-In is not configured.', 500);
    }

    if (!credential || typeof credential !== 'string') {
        throw createHttpError('Invalid Google credential.', 400);
    }

    let ticket;

    try {
        ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });
    } catch {
        throw createHttpError(
            invalidCredentialMessage || 'Google verification failed. Please try again.',
            401
        );
    }

    const payload = ticket.getPayload();

    if (
        !payload ||
        !payload.sub ||
        !payload.email ||
        payload.email_verified !== true
    ) {
        throw createHttpError('A verified Google email address is required.', 401);
    }

    return payload;
};

// =========================================
// GENERATE AND SEND VERIFICATION OTP
// =========================================

const generateAndSendOTP = async (user) => {
    const now = new Date();
    const currentOTP = user.otp || {};
    const isResend = Boolean(currentOTP.codeHash);

    if (currentOTP.lockedUntil && currentOTP.lockedUntil > now) {
        throw createHttpError('Too many incorrect attempts. Try again later.', 429);
    }

    if (isResend) {
        if (currentOTP.resendAvailableAt && currentOTP.resendAvailableAt > now) {
            throw createHttpError('Please wait before requesting another OTP.', 429);
        }

        if (currentOTP.resendCount >= OTP_CONFIG.MAX_RESEND_COUNT) {
            throw createHttpError('Maximum OTP resend attempts reached.', 429);
        }
    }

    const otp = generateOtp();

    user.otp = {
        codeHash: hashValue(otp),
        expiresAt: new Date(now.getTime() + OTP_CONFIG.EXPIRY_MINUTES * MS.MINUTE),
        resendAvailableAt: new Date(now.getTime() + OTP_CONFIG.RESEND_COOLDOWN_SECONDS * MS.SECOND),
        resendCount: isResend ? currentOTP.resendCount + 1 : 0,
        failedAttempts: 0,
        lockedUntil: null
    };

    await user.save();

    await sendOtpEmail({
        to: user.email,
        subject: 'Verify your ELAN account',
        heading: 'Welcome to ELAN!',
        description: 'Your email verification code is:',
        otp,
        expiryMinutes: OTP_CONFIG.EXPIRY_MINUTES,
        footerNote: 'If you did not create an ELAN account, please ignore this email.'
    });

    return true;
};

// =========================================
// LOGIN
// =========================================

const loginService = async ({ email, password, reactivate = false }) => {
    const user = await User.findOne({
        email: email.toLowerCase().trim()
    });

    if (!user) {
        throw createHttpError('Invalid email or password.', 401);
    }

    if (user.status === USER_STATUS.BLOCKED) {
        throw createHttpError(
            'Your account has been blocked by the administrator. Please contact customer support for assistance.',
            403,
            ERROR_CODES.ACCOUNT_BLOCKED
        );
    }

    if (
        user.status !== USER_STATUS.ACTIVE &&
        user.status !== USER_STATUS.DEACTIVATED
    ) {
        throw createHttpError(
            'Please verify your account before logging in.',
            403,
            ERROR_CODES.ACCOUNT_NOT_ACTIVE
        );
    }

    if (!user.passwordHash) {
        throw createHttpError(
            'This account does not have a password. Please use Google Sign-In or set up a password through your account settings.',
            400,
            ERROR_CODES.PASSWORD_NOT_CONFIGURED
        );
    }

    const isPasswordValid = await comparePassword(password, user.passwordHash);

    if (!isPasswordValid) {
        throw createHttpError('Invalid email or password.', 401);
    }

    if (user.status === USER_STATUS.DEACTIVATED) {
        if (!reactivate) {
            throw createHttpError(
                'Your account is currently deactivated. Click below to reactivate it and sign in.',
                403,
                ERROR_CODES.ACCOUNT_DEACTIVATED
            );
        }

        user.status = USER_STATUS.ACTIVE;
        user.deactivatedAt = null;
    }

    user.lastLoginAt = new Date();
    await user.save();

    await retryReferralRewards(user, 'REFERRAL REWARD RETRY ERROR');

    return {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        token: createCustomerJwt(user)
    };
};

// =========================================
// LOGOUT
// =========================================

const logoutService = async (userId) => {
    const user = await User.findByIdAndUpdate(
        userId,
        {
            $set: { lastLogoutAt: new Date() },
            $inc: { tokenVersion: 1 }
        },
        { new: true }
    );

    if (!user) {
        throw createHttpError('Customer account not found.', 404);
    }

    return true;
};

// =========================================
// SIGNUP
// =========================================

const signupService = async (userData) => {
    const {
        firstName,
        lastName,
        email,
        phone,
        password,
        referralCode
    } = userData;

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser && existingUser.status !== USER_STATUS.PENDING_VERIFICATION) {
        throw createHttpError('An account with this email already exists.', 409);
    }

    if (phone) {
        const phoneQuery = existingUser
            ? { phone, _id: { $ne: existingUser._id } }
            : { phone };

        const existingPhone = await User.findOne(phoneQuery).select('_id');

        if (existingPhone) {
            throw createHttpError('This phone number is already registered.', 409);
        }
    }

    if (existingUser) {
        await generateAndSendOTP(existingUser);

        return {
            id: existingUser._id,
            firstName: existingUser.firstName,
            lastName: existingUser.lastName,
            email: existingUser.email,
            referralCode: existingUser.referralCode,
            status: existingUser.status,
            welcomeCoupon: null
        };
    }

    let referringUser = null;

    if (referralCode) {
        referringUser = await User.findOne({
            referralCode: referralCode.toUpperCase().trim(),
            status: USER_STATUS.ACTIVE
        });

        if (!referringUser) {
            throw createHttpError('Invalid referral code.', 400);
        }
    }

    const passwordHash = await hashPassword(password);

    const newUser = await User.create({
        firstName,
        lastName,
        email: normalizedEmail,
        phone: phone || undefined,
        passwordHash,
        referredBy: referringUser ? referringUser._id : null
    });

    await generateAndSendOTP(newUser);

    return {
        id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        referralCode: newUser.referralCode,
        status: newUser.status,
        welcomeCoupon: null
    };
};

// =========================================
// VERIFY SIGNUP OTP
// =========================================

const verifyOtpService = async ({ email, otp }) => {
    const user = await User.findOne({
        email: email.toLowerCase().trim()
    });

    if (!user || user.status !== USER_STATUS.PENDING_VERIFICATION) {
        throw createHttpError('Invalid verification request.', 400);
    }

    const now = new Date();

    if (user.otp.lockedUntil && user.otp.lockedUntil > now) {
        throw createHttpError('Too many incorrect attempts. Try again later.', 429);
    }

    if (!user.otp.codeHash || !user.otp.expiresAt || user.otp.expiresAt <= now) {
        throw createHttpError('OTP has expired. Please request a new one.', 400);
    }

    if (!isHashMatch(otp, user.otp.codeHash)) {
        user.otp.failedAttempts += 1;

        if (user.otp.failedAttempts >= OTP_CONFIG.MAX_FAILED_ATTEMPTS) {
            user.otp.lockedUntil = new Date(
                now.getTime() + OTP_CONFIG.LOCK_DURATION_MINUTES * MS.MINUTE
            );
        }

        await user.save();

        throw createHttpError('Incorrect OTP.', 400);
    }

    user.otp = {
        codeHash: null,
        expiresAt: null,
        resendAvailableAt: null,
        resendCount: 0,
        failedAttempts: 0,
        lockedUntil: null
    };

    if (user.accountSetup?.isRequired) {
        const setupToken = crypto.randomBytes(TOKEN_CONFIG.RESET_TOKEN_BYTES).toString('hex');

        user.accountSetup.emailVerifiedAt = now;
        user.accountSetup.tokenHash = hashValue(setupToken);
        user.accountSetup.tokenExpiresAt = new Date(
            now.getTime() + OTP_CONFIG.ACCOUNT_SETUP_EXPIRY_MINUTES * MS.MINUTE
        );

        await user.save();

        const setupUrl = `${process.env.APP_URL}/set-password?token=${setupToken}`;

        await sendEmail({
            to: user.email,
            subject: 'Complete your ELAN account setup',
            text: `Your email has been verified. Set your password using this link: ${setupUrl}. This link expires in ${OTP_CONFIG.ACCOUNT_SETUP_EXPIRY_MINUTES} minutes.`,
            html: `
                <h2>Welcome to ELAN Eyewear!</h2>
                <p>Your email address has been verified.</p>
                <p>Complete your account setup by creating your password:</p>
                <p><a href="${setupUrl}">Set Your Password</a></p>
                <p>This link expires in ${OTP_CONFIG.ACCOUNT_SETUP_EXPIRY_MINUTES} minutes.</p>
                <p>If you did not expect this email, please contact support.</p>
            `
        });

        return {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            status: user.status,
            requiresPasswordSetup: true,
            rewardsPending: false
        };
    }

    user.status = USER_STATUS.ACTIVE;
    await user.save();

    const rewardsPending = await retryReferralRewards(user, 'REFERRAL REWARD PROCESSING ERROR');

    return {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        status: user.status,
        requiresPasswordSetup: false,
        rewardsPending
    };
};

// =========================================
// REQUEST PASSWORD RESET OTP
// =========================================

const requestPasswordResetOtp = async (email) => {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
        email: normalizedEmail,
        status: USER_STATUS.ACTIVE
    });

    if (!user) {
        return {
            success: true,
            message: 'If an account exists, a password reset OTP has been sent.'
        };
    }

    const resetOtp = user.passwordResetOtp || {};
    const now = new Date();
    const hasActiveOtp = Boolean(
        resetOtp.codeHash &&
        resetOtp.expiresAt &&
        resetOtp.expiresAt > now
    );

    if (resetOtp.lockedUntil && resetOtp.lockedUntil > now) {
        throw createHttpError('Too many attempts. Please try again later.', 429);
    }

    if (hasActiveOtp && resetOtp.resendAvailableAt && resetOtp.resendAvailableAt > now) {
        throw createHttpError('Please wait before requesting another OTP.', 429);
    }

    if (hasActiveOtp && resetOtp.resendCount >= OTP_CONFIG.MAX_RESEND_COUNT) {
        throw createHttpError('Maximum OTP resend limit reached.', 429);
    }

    const otp = generateOtp();

    user.passwordResetOtp = {
        codeHash: hashValue(otp),
        expiresAt: new Date(now.getTime() + OTP_CONFIG.EXPIRY_MINUTES * MS.MINUTE),
        resendAvailableAt: new Date(now.getTime() + OTP_CONFIG.RESEND_COOLDOWN_SECONDS * MS.SECOND),
        resendCount: hasActiveOtp ? resetOtp.resendCount + 1 : 1,
        failedAttempts: 0,
        lockedUntil: null,
        resetTokenHash: null,
        resetTokenExpiresAt: null
    };

    await user.save();

    try {
        await sendOtpEmail({
            to: user.email,
            subject: 'Reset your ELAN password',
            heading: 'Password Reset Request',
            description: 'Your password reset verification code is:',
            otp,
            expiryMinutes: OTP_CONFIG.EXPIRY_MINUTES,
            footerNote: 'If you did not request a password reset, please ignore this email.'
        });
    } catch {
        user.passwordResetOtp = createEmptyPasswordResetOtp();
        await user.save();

        throw createHttpError('Unable to send OTP email. Please try again.', 500);
    }

    return {
        success: true,
        message: 'If an account exists, a password reset OTP has been sent.'
    };
};

// =========================================
// VERIFY PASSWORD RESET OTP
// =========================================

const verifyPasswordResetOtp = async (email, otp) => {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
        email: normalizedEmail,
        status: USER_STATUS.ACTIVE
    });

    if (!user || !user.passwordResetOtp?.codeHash) {
        throw createHttpError('Invalid or expired OTP.', 400);
    }

    const resetOtp = user.passwordResetOtp;
    const now = new Date();

    if (resetOtp.lockedUntil && resetOtp.lockedUntil > now) {
        throw createHttpError('Too many attempts. Please try again later.', 429);
    }

    if (!resetOtp.expiresAt || resetOtp.expiresAt <= now) {
        throw createHttpError('OTP has expired. Please request a new OTP.', 400);
    }

    if (!isHashMatch(otp, resetOtp.codeHash)) {
        resetOtp.failedAttempts = (resetOtp.failedAttempts || 0) + 1;

        const isLocked = resetOtp.failedAttempts >= OTP_CONFIG.MAX_FAILED_ATTEMPTS;

        if (isLocked) {
            resetOtp.lockedUntil = new Date(
                now.getTime() + OTP_CONFIG.LOCK_DURATION_MINUTES * MS.MINUTE
            );
        }

        await user.save();

        throw createHttpError(
            isLocked
                ? `Too many incorrect attempts. Try again after ${OTP_CONFIG.LOCK_DURATION_MINUTES} minutes.`
                : 'Invalid OTP.',
            isLocked ? 429 : 400
        );
    }

    const resetToken = crypto.randomBytes(TOKEN_CONFIG.RESET_TOKEN_BYTES).toString('hex');

    resetOtp.codeHash = null;
    resetOtp.expiresAt = null;
    resetOtp.resendAvailableAt = null;
    resetOtp.resetTokenHash = hashValue(resetToken);
    resetOtp.resetTokenExpiresAt = new Date(
        now.getTime() + OTP_CONFIG.RESET_TOKEN_EXPIRY_MINUTES * MS.MINUTE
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

// =========================================
// RESET PASSWORD
// =========================================

const resetPassword = async (resetToken, newPassword) => {
    if (typeof resetToken !== 'string' || !REGEX.HEX_TOKEN_64.test(resetToken)) {
        throw createHttpError('Invalid or expired password reset session.', 400);
    }

    const user = await User.findOne({
        status: USER_STATUS.ACTIVE,
        'passwordResetOtp.resetTokenHash': hashValue(resetToken),
        'passwordResetOtp.resetTokenExpiresAt': { $gt: new Date() }
    });

    if (!user) {
        throw createHttpError('Invalid or expired password reset session.', 400);
    }

    user.passwordHash = await hashPassword(newPassword);
    user.passwordResetOtp = createEmptyPasswordResetOtp();

    await user.save();

    return {
        success: true,
        message: 'Password reset successfully. Please login with your new password.'
    };
};

// =========================================
// SETUP FIRST PASSWORD
// =========================================

const setupPassword = async (setupToken, newPassword) => {
    if (typeof setupToken !== 'string' || !REGEX.HEX_TOKEN_64.test(setupToken)) {
        throw createHttpError('Invalid or expired account setup link.', 400);
    }

    const user = await User.findOne({
        status: USER_STATUS.PENDING_VERIFICATION,
        'accountSetup.isRequired': true,
        'accountSetup.tokenHash': hashValue(setupToken),
        'accountSetup.tokenExpiresAt': { $gt: new Date() }
    });

    if (!user) {
        throw createHttpError('Invalid or expired account setup link.', 400);
    }

    user.passwordHash = await hashPassword(newPassword);
    user.accountSetup = {
        isRequired: false,
        tokenHash: null,
        tokenExpiresAt: null,
        emailVerifiedAt: user.accountSetup.emailVerifiedAt || new Date()
    };
    user.status = USER_STATUS.ACTIVE;

    await user.save();

    const rewardsPending = await retryReferralRewards(user, 'REFERRAL REWARD PROCESSING ERROR');

    return {
        success: true,
        message: 'Password created successfully. You can now log in.',
        rewardsPending
    };
};

// =========================================
// RESEND VERIFICATION OTP
// =========================================

const resendOtpService = async (email) => {
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
        email: normalizedEmail,
        status: USER_STATUS.PENDING_VERIFICATION
    });

    if (!user) {
        return {
            message: 'If your account is awaiting verification, a new OTP will be sent.'
        };
    }

    await generateAndSendOTP(user);

    return {
        message: 'A new verification OTP has been sent to your email.'
    };
};

// =========================================
// GOOGLE AUTHENTICATION
// =========================================

const googleAuthService = async (credential, reactivate = false) => {
    const payload = await verifyGoogleCredential(credential);

    const googleId = payload.sub;
    const email = payload.email.toLowerCase().trim();

    let user = await User.findOne({ googleId });

    if (!user) {
        const existingEmailUser = await User.findOne({ email });

        if (existingEmailUser) {
            throw createHttpError(
                'An account with this email already exists. Please sign in using your password.',
                409
            );
        }

        user = await User.create({
            firstName: payload.given_name || 'ELAN',
            lastName: payload.family_name || 'Customer',
            email,
            googleId,
            profileImage: payload.picture || null,
            passwordHash: null,
            status: USER_STATUS.ACTIVE
        });
    } else {
        if (user.status === USER_STATUS.DEACTIVATED) {
            if (!reactivate) {
                throw createHttpError(
                    'Your account is currently deactivated. Click below to reactivate it and sign in.',
                    403,
                    ERROR_CODES.ACCOUNT_DEACTIVATED
                );
            }

            user.status = USER_STATUS.ACTIVE;
            user.deactivatedAt = null;
        } else {
            assertAccountActive(
                user,
                'Your account is not currently active. Please verify your account.'
            );
        }

        if (payload.picture) {
            user.profileImage = payload.picture;
        }
    }

    user.lastLoginAt = new Date();
    await user.save();

    await retryReferralRewards(user, 'GOOGLE REFERRAL REWARD ERROR');

    return {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        token: createCustomerJwt(user)
    };
};

// =========================================
// LINK GOOGLE ACCOUNT
// =========================================

const linkGoogleAccountService = async (userId, credential) => {
    const payload = await verifyGoogleCredential(
        credential,
        'Google verification failed. Please try again.'
    );

    const googleId = payload.sub;
    const googleEmail = payload.email.toLowerCase().trim();

    const user = await User.findById(userId);

    if (!user || user.status !== USER_STATUS.ACTIVE) {
        throw createHttpError('Your ELAN account is invalid or inactive.', 403);
    }

    if (user.email !== googleEmail) {
        throw createHttpError(
            'Please use the Google account associated with your ELAN email address.',
            403
        );
    }

    const existingGoogleUser = await User.findOne({ googleId });

    if (
        existingGoogleUser &&
        existingGoogleUser._id.toString() !== user._id.toString()
    ) {
        throw createHttpError(
            'This Google account is already linked to another ELAN account.',
            409
        );
    }

    if (user.googleId && user.googleId !== googleId) {
        throw createHttpError(
            'A different Google account is already linked to your ELAN account.',
            409
        );
    }

    if (!user.googleId) {
        user.googleId = googleId;

        if (payload.picture) {
            user.profileImage = payload.picture;
        }

        try {
            await user.save();
        } catch (saveError) {
            if (saveError.code === 11000) {
                throw createHttpError(
                    'This Google account is already linked to another customer.',
                    409
                );
            }

            throw saveError;
        }
    }

    return {
        id: user._id,
        email: user.email,
        googleLinked: true,
        message: 'Google account linked successfully.'
    };
};

module.exports = {
    loginService,
    logoutService,
    signupService,
    googleAuthService,
    linkGoogleAccountService,
    generateAndSendOTP,
    resendOtpService,
    requestPasswordResetOtp,
    verifyOtpService,
    verifyPasswordResetOtp,
    resetPassword,
    setupPassword
};
