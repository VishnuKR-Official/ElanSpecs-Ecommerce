
const { verifyPasswordResetOtp } = require('../../06-services/customer/verifyPasswordResetOtpService');

const verifyPasswordResetOtpController = async (req, res) => {
    try {
        const result = await verifyPasswordResetOtp(
            req.body.email,
            req.body.otp
        );

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                resetToken: result.resetToken
            }
        });
    } catch (error) {
        return res.status(error.statusCode || 400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = verifyPasswordResetOtpController;
