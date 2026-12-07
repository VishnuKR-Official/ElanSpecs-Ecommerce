
const crypto = require('crypto');
const User = require('../../07-models/User');

const { issueReferralRewards } = require('./referralRewardService');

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
        const error = new Error(
            'Too many incorrect attempts. Try again later.'
        );
        error.statusCode = 429;
        throw error;
    }

    if (
        !user.otp.codeHash ||
        !user.otp.expiresAt ||
        user.otp.expiresAt <= now
    ) {
        const error = new Error(
            'OTP has expired. Please request a new one.'
        );
        error.statusCode = 400;
        throw error;
    }

    const submittedHash = crypto
        .createHash('sha256')
        .update(otp)
        .digest('hex');

    const isValid = crypto.timingSafeEqual(
        Buffer.from(submittedHash, 'hex'),
        Buffer.from(user.otp.codeHash, 'hex')
    );

    if (!isValid) {
        user.otp.failedAttempts += 1;

        if (user.otp.failedAttempts >= 5) {
            user.otp.lockedUntil = new Date(
                now.getTime() + 15 * 60 * 1000
            );
        }

        await user.save();

        const error = new Error('Incorrect OTP.');
        error.statusCode = 400;
        throw error;
    }

    // Activate customer and clear OTP.
    user.status = 'ACTIVE';

    user.otp = {
        codeHash: null,
        expiresAt: null,
        resendAvailableAt: null,
        resendCount: 0,
        failedAttempts: 0,
        lockedUntil: null
    };

    await user.save();

    let rewardsPending = false;

    // Rewards failure must not undo successful email verification.
    if (user.referredBy && !user.referralRewardsIssuedAt) {
        try {
            await issueReferralRewards(user._id);
        } catch (error) {
            rewardsPending = true;
            console.error(
                'REFERRAL REWARD PROCESSING ERROR:',
                error.message
            );
        }
    }

    return {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        status: user.status,
        rewardsPending
    };
};

module.exports = verifyOtpService;
