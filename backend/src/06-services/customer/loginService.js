
const User = require('../../07-models/User');
const { comparePassword } = require('../../09-utils/password');
const { issueReferralRewards } = require('./referralRewardService');
const jwt = require('jsonwebtoken');

const loginService = async ({ email, password }) => {
    const user = await User.findOne({
        email: email.toLowerCase().trim()
    });

    if (!user) {
        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    if (user.status !== 'ACTIVE') {
        const error = new Error('Please verify your account before logging in.');
        error.statusCode = 403;
        throw error;
    }

    const isPasswordValid = await comparePassword(
        password,
        user.passwordHash
    );

    if (!isPasswordValid) {
        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    if (user.referredBy && !user.referralRewardsIssuedAt) {
    try {
        await issueReferralRewards(user._id);
    } catch (error) {
        console.error(
            'REFERRAL REWARD RETRY ERROR:',
            error.message
        );
    }
}

    const token = jwt.sign(
        { userId: user._id },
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

module.exports = loginService;
