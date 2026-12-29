const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

const User = require('../../07-models/User');
const DeletedCustomer = require('../../07-models/DeletedCustomer');

const {
    hashCustomerEmail
} = require('../../09-utils/deletedCustomerUtils');

const {
    hashPassword,
    comparePassword
} = require('../../09-utils/password');

const { sendEmail } = require('../shared/emailService');
const {
    issueReferralCoupon,
    issueReferralRewards
} = require('./referralService');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// =========================================
// GENERATE AND SEND VERIFICATION OTP
// =========================================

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
        if (currentOTP.resendAvailableAt && currentOTP.resendAvailableAt > now) {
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

    const codeHash = crypto.createHash('sha256')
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


// =========================================
// LOGIN
// =========================================

const loginService = async ({ email, password }) => {
    const user = await User.findOne({
        email: email.toLowerCase().trim()
    });

    if (!user) {
        const deletedAccount = await DeletedCustomer.findOne({
            emailHash: hashCustomerEmail(email),
            deletionSource: 'ADMIN'
        });

        if (deletedAccount) {
            const error = new Error(
                'Your account was deleted by the administrator. Please contact customer support for assistance.'
            );
            error.statusCode = 403;
            error.code = 'ACCOUNT_DELETED';
            throw error;
        }

        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    if (user.status === 'BLOCKED') {
        const error = new Error(
            'Your account has been blocked by the administrator. Please contact customer support for assistance.'
        );
        error.statusCode = 403;
        error.code = 'ACCOUNT_BLOCKED';
        throw error;
    }

    if (user.status !== 'ACTIVE') {
        const error = new Error('Please verify your account before logging in.');
        error.statusCode = 403;
        error.code = 'ACCOUNT_NOT_ACTIVE';
        throw error;
    }

    if (!user.passwordHash) {
        const error = new Error(
            'This account does not have a password. Please use Google Sign-In or set up a password through your account settings.'
        );
        error.statusCode = 400;
        error.code = 'PASSWORD_NOT_CONFIGURED';
        throw error;
    }

    const isPasswordValid = await comparePassword(password, user.passwordHash);

    if (!isPasswordValid) {
        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    user.lastLoginAt = new Date();
    await user.save();

    if (user.referredBy && !user.referralRewardsIssuedAt) {
        try {
            await issueReferralRewards(user._id);
        } catch (error) {
            console.error('REFERRAL REWARD RETRY ERROR:', error.message);
        }
    }

    const token = jwt.sign(
        {
            userId: user._id,
            tokenVersion: user.tokenVersion
        },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    );

    return {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        token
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
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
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

    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        if (existingUser.status !== 'PENDING_VERIFICATION') {
            const error = new Error('An account with this email already exists.');
            error.statusCode = 409;
            throw error;
        }

        if (phone) {
            const existingPhone = await User.findOne({
                phone,
                _id: { $ne: existingUser._id }
            });

            if (existingPhone) {
                const error = new Error('This phone number is already registered.');
                error.statusCode = 409;
                throw error;
            }
        }

        const isPasswordValid = await comparePassword(
            password,
            existingUser.passwordHash
        );

        if (!isPasswordValid) {
            const error = new Error('Invalid email or password.');
            error.statusCode = 401;
            throw error;
        }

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

    if (phone) {
        const existingPhone = await User.findOne({ phone });

        if (existingPhone) {
            const error = new Error('This phone number is already registered.');
            error.statusCode = 409;
            throw error;
        }
    }

    let referringUser = null;

    if (referralCode) {
        referringUser = await User.findOne({
            referralCode: referralCode.toUpperCase().trim(),
            status: 'ACTIVE'
        });

        if (!referringUser) {
            const error = new Error('Invalid referral code.');
            error.statusCode = 400;
            throw error;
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

    if (!user || user.status !== 'PENDING_VERIFICATION') {
        const error = new Error('Invalid verification request.');
        error.statusCode = 400;
        throw error;
    }

    const now = new Date();

    if (user.otp.lockedUntil && user.otp.lockedUntil > now) {
        const error = new Error('Too many incorrect attempts. Try again later.');
        error.statusCode = 429;
        throw error;
    }

    if (!user.otp.codeHash || !user.otp.expiresAt || user.otp.expiresAt <= now) {
        const error = new Error('OTP has expired. Please request a new one.');
        error.statusCode = 400;
        throw error;
    }

    const submittedHash = crypto.createHash('sha256')
        .update(otp)
        .digest('hex');

    const isValid = crypto.timingSafeEqual(
        Buffer.from(submittedHash, 'hex'),
        Buffer.from(user.otp.codeHash, 'hex')
    );

    if (!isValid) {
        user.otp.failedAttempts += 1;

        if (user.otp.failedAttempts >= 5) {
            user.otp.lockedUntil = new Date(now.getTime() + 15 * 60 * 1000);
        }

        await user.save();

        const error = new Error('Incorrect OTP.');
        error.statusCode = 400;
        throw error;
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
        const setupToken = crypto.randomBytes(32).toString('hex');

        user.accountSetup.emailVerifiedAt = now;
        user.accountSetup.tokenHash = crypto.createHash('sha256')
            .update(setupToken)
            .digest('hex');

        user.accountSetup.tokenExpiresAt = new Date(now.getTime() + 30 * 60 * 1000);

        await user.save();

        const setupUrl = `${process.env.APP_URL}/set-password?token=${setupToken}`;

        await sendEmail({
            to: user.email,
            subject: 'Complete your ELAN account setup',
            text: `Your email has been verified. Set your password using this link: ${setupUrl}. This link expires in 30 minutes.`,
            html: `
                <h2>Welcome to ELAN Eyewear!</h2>
                <p>Your email address has been verified.</p>
                <p>Complete your account setup by creating your password:</p>
                <p><a href="${setupUrl}">Set Your Password</a></p>
                <p>This link expires in 30 minutes.</p>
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

    user.status = 'ACTIVE';
    await user.save();

    let rewardsPending = false;

    if (user.referredBy && !user.referralRewardsIssuedAt) {
        try {
            await issueReferralRewards(user._id);
        } catch (error) {
            rewardsPending = true;
            console.error('REFERRAL REWARD PROCESSING ERROR:', error.message);
        }
    }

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

    if (!user) {
        return {
            success: true,
            message: 'If an account exists, a password reset OTP has been sent.'
        };
    }

    const resetOtp = user.passwordResetOtp || {};
    const now = new Date();

    const hasActiveOtp =
        resetOtp.codeHash &&
        resetOtp.expiresAt &&
        resetOtp.expiresAt > now;

    if (resetOtp.lockedUntil && resetOtp.lockedUntil > now) {
        const error = new Error('Too many attempts. Please try again later.');
        error.statusCode = 429;
        throw error;
    }

    if (
        hasActiveOtp &&
        resetOtp.resendAvailableAt &&
        resetOtp.resendAvailableAt > now
    ) {
        const error = new Error('Please wait before requesting another OTP.');
        error.statusCode = 429;
        throw error;
    }

    if (hasActiveOtp && resetOtp.resendCount >= MAX_RESEND_COUNT) {
        const error = new Error('Maximum OTP resend limit reached.');
        error.statusCode = 429;
        throw error;
    }

    const nextResendCount = hasActiveOtp ? resetOtp.resendCount + 1 : 1;
    const otp = generatePasswordResetOtp();

    user.passwordResetOtp = {
        codeHash: hashOtp(otp),
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
        resendAvailableAt: new Date(Date.now() + RESEND_COOLDOWN_SECONDS * 1000),
        resendCount: nextResendCount,
        failedAttempts: 0,
        lockedUntil: null,
        resetTokenHash: null,
        resetTokenExpiresAt: null
    };

    await user.save();

    try {
        await sendEmail({
            to: user.email,
            subject: 'Reset your ELAN password',
            text: `Your ELAN password reset OTP is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`
        });
    } catch (error) {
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

        const emailError = new Error('Unable to send OTP email. Please try again.');
        emailError.statusCode = 500;
        throw emailError;
    }

    return {
        success: true,
        message: 'If an account exists, a password reset OTP has been sent.'
    };
};

// =========================================
// VERIFY PASSWORD RESET OTP
// =========================================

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

    if (resetOtp.lockedUntil && resetOtp.lockedUntil > now) {
        const error = new Error('Too many attempts. Please try again later.');
        error.statusCode = 429;
        throw error;
    }

    if (!resetOtp.expiresAt || resetOtp.expiresAt <= now) {
        const error = new Error('OTP has expired. Please request a new OTP.');
        error.statusCode = 400;
        throw error;
    }

    const submittedHash = hashValue(otp);
    const storedHashBuffer = Buffer.from(resetOtp.codeHash, 'hex');
    const submittedHashBuffer = Buffer.from(submittedHash, 'hex');

    const isValid =
        storedHashBuffer.length === submittedHashBuffer.length &&
        crypto.timingSafeEqual(storedHashBuffer, submittedHashBuffer);

    if (!isValid) {
        resetOtp.failedAttempts = (resetOtp.failedAttempts || 0) + 1;

        if (resetOtp.failedAttempts >= MAX_FAILED_ATTEMPTS) {
            resetOtp.lockedUntil = new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000);
        }

        await user.save();

        const error = new Error(
            resetOtp.failedAttempts >= MAX_FAILED_ATTEMPTS
                ? 'Too many incorrect attempts. Try again after 15 minutes.'
                : 'Invalid OTP.'
        );

        error.statusCode = resetOtp.failedAttempts >= MAX_FAILED_ATTEMPTS ? 429 : 400;
        throw error;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    resetOtp.codeHash = null;
    resetOtp.expiresAt = null;
    resetOtp.resendAvailableAt = null;
    resetOtp.resetTokenHash = hashValue(resetToken);
    resetOtp.resetTokenExpiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000);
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

const hashToken = (token) => {
    return crypto.createHash('sha256').update(token).digest('hex');
};

const resetPassword = async (resetToken, newPassword) => {
    if (
        typeof resetToken !== 'string' ||
        !/^[a-f0-9]{64}$/i.test(resetToken)
    ) {
        const error = new Error('Invalid or expired password reset session.');
        error.statusCode = 400;
        throw error;
    }

    const submittedTokenHash = hashToken(resetToken);

    const user = await User.findOne({
        status: 'ACTIVE',
        'passwordResetOtp.resetTokenHash': submittedTokenHash,
        'passwordResetOtp.resetTokenExpiresAt': { $gt: new Date() }
    });

    if (!user) {
        const error = new Error('Invalid or expired password reset session.');
        error.statusCode = 400;
        throw error;
    }

    user.passwordHash = await hashPassword(newPassword);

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

    return {
        success: true,
        message: 'Password reset successfully. Please login with your new password.'
    };
};

// =========================================
// SETUP FIRST PASSWORD
// =========================================

const setupPassword = async (setupToken, newPassword) => {
    if (
        typeof setupToken !== 'string' ||
        !/^[a-f0-9]{64}$/i.test(setupToken)
    ) {
        const error = new Error('Invalid or expired account setup link.');
        error.statusCode = 400;
        throw error;
    }

    const submittedTokenHash = hashToken(setupToken);

    const user = await User.findOne({
        status: 'PENDING_VERIFICATION',
        'accountSetup.isRequired': true,
        'accountSetup.tokenHash': submittedTokenHash,
        'accountSetup.tokenExpiresAt': { $gt: new Date() }
    });

    if (!user) {
        const error = new Error('Invalid or expired account setup link.');
        error.statusCode = 400;
        throw error;
    }

    user.passwordHash = await hashPassword(newPassword);

    user.accountSetup = {
        isRequired: false,
        tokenHash: null,
        tokenExpiresAt: null,
        emailVerifiedAt: user.accountSetup.emailVerifiedAt || new Date()
    };

    user.status = 'ACTIVE';
    await user.save();

    let rewardsPending = false;

    if (user.referredBy && !user.referralRewardsIssuedAt) {
        try {
            await issueReferralRewards(user._id);
        } catch (error) {
            rewardsPending = true;
            console.error('REFERRAL REWARD PROCESSING ERROR:', error.message);
        }
    }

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
        status: 'PENDING_VERIFICATION'
    });

    // Avoid revealing whether an email address has an account.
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

const googleAuthService = async (credential) => {
    if (!process.env.GOOGLE_CLIENT_ID) {
        const error = new Error('Google Sign-In is not configured.');
        error.statusCode = 500;
        throw error;
    }

    if (!credential || typeof credential !== 'string') {
        const error = new Error('Invalid Google credential.');
        error.statusCode = 400;
        throw error;
    }

    const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    if (
        !payload ||
        !payload.sub ||
        !payload.email ||
        payload.email_verified !== true
    ) {
        const error = new Error(
            'Google account email must be verified.'
        );
        error.statusCode = 401;
        throw error;
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase().trim();

    let user = await User.findOne({ googleId });

    if (!user) {
        const existingEmailUser = await User.findOne({ email });

        if (existingEmailUser) {
            const error = new Error(
                'An account with this email already exists. Please sign in using your password.'
            );
            error.statusCode = 409;
            throw error;
        }

        const deletedAccount = await DeletedCustomer.findOne({
            emailHash: hashCustomerEmail(email),
            deletionSource: 'ADMIN'
        });

        if (deletedAccount) {
            const error = new Error(
                'Your account was deleted by the administrator. Please contact customer support for assistance.'
            );
            error.statusCode = 403;
            error.code = 'ACCOUNT_DELETED';
            throw error;
        }

        user = await User.create({
            firstName: payload.given_name || 'ELAN',
            lastName: payload.family_name || 'Customer',
            email,
            googleId,
            profileImage: payload.picture || null,
            passwordHash: null,
            status: 'ACTIVE'
        });
    } else {
        if (user.status === 'BLOCKED') {
            const error = new Error(
                'Your account has been blocked by the administrator. Please contact customer support for assistance.'
            );
            error.statusCode = 403;
            error.code = 'ACCOUNT_BLOCKED';
            throw error;
        }

        if (user.status !== 'ACTIVE') {
            const error = new Error(
                'Your account is not currently active. Please verify your account.'
            );
            error.statusCode = 403;
            error.code = 'ACCOUNT_NOT_ACTIVE';
            throw error;
        }

        if (payload.picture) {
            user.profileImage = payload.picture;
            await user.save();
        }
    }

    user.lastLoginAt = new Date();
    await user.save();

    if (user.referredBy && !user.referralRewardsIssuedAt) {
        try {
            await issueReferralRewards(user._id);
        } catch (error) {
            console.error(
                'GOOGLE REFERRAL REWARD ERROR:',
                error.message
            );
        }
    }

    const token = jwt.sign(
        {
            userId: user._id,
            tokenVersion: user.tokenVersion
        },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    );

    return {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        token
    };
};

// =========================================
// LINK GOOGLE ACCOUNT
// =========================================

const linkGoogleAccountService = async (userId, credential) => {
    if (!process.env.GOOGLE_CLIENT_ID) {
        const error = new Error(
            'Google Sign-In is not configured.'
        );
        error.statusCode = 500;
        throw error;
    }

    if (!credential || typeof credential !== 'string') {
        const error = new Error(
            'Invalid Google credential.'
        );
        error.statusCode = 400;
        throw error;
    }

    let ticket;

    try {
        ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });
    } catch (verificationError) {
        const error = new Error(
            'Google verification failed. Please try again.'
        );
        error.statusCode = 401;
        throw error;
    }

    const payload = ticket.getPayload();

    if (
        !payload ||
        !payload.sub ||
        !payload.email ||
        payload.email_verified !== true
    ) {
        const error = new Error(
            'A verified Google email address is required.'
        );
        error.statusCode = 401;
        throw error;
    }

    const googleId = payload.sub;
    const googleEmail = payload.email.toLowerCase().trim();

    const user = await User.findById(userId);

    if (!user || user.status !== 'ACTIVE') {
        const error = new Error(
            'Your ELAN account is invalid or inactive.'
        );
        error.statusCode = 403;
        throw error;
    }

    if (user.email !== googleEmail) {
        const error = new Error(
            'Please use the Google account associated with your ELAN email address.'
        );
        error.statusCode = 403;
        throw error;
    }

    const existingGoogleUser = await User.findOne({
        googleId
    });

    if (
        existingGoogleUser &&
        existingGoogleUser._id.toString() !== user._id.toString()
    ) {
        const error = new Error(
            'This Google account is already linked to another ELAN account.'
        );
        error.statusCode = 409;
        throw error;
    }

    if (user.googleId && user.googleId !== googleId) {
        const error = new Error(
            'A different Google account is already linked to your ELAN account.'
        );
        error.statusCode = 409;
        throw error;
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
                const error = new Error(
                    'This Google account is already linked to another customer.'
                );
                error.statusCode = 409;
                throw error;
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