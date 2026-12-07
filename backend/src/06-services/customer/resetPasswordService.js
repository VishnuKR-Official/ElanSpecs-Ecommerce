
const crypto = require('crypto');
const User = require('../../07-models/User');
const { hashPassword } = require('../../09-utils/password');

const hashToken = (token) => {
    return crypto.createHash('sha256').update(token).digest('hex');
};

const resetPassword = async (resetToken, newPassword) => {

    // Validate reset token.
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
        'passwordResetOtp.resetTokenExpiresAt': {
            $gt: new Date()
        }
    });

    if (!user) {
        const error = new Error('Invalid or expired password reset session.');
        error.statusCode = 400;
        throw error;
    }

    // Hash the new password.
    const passwordHash = await hashPassword(newPassword);

    user.passwordHash = passwordHash;

    // Invalidate reset token and clear OTP details.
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

module.exports = {
    resetPassword
};
