
const { requestPasswordResetOtp } = require('../../06-services/customer/passwordResetOtpService');

const forgotPasswordController = async (req, res) => {
    try {
        const result = await requestPasswordResetOtp(req.body.email);

        return res.status(200).json(result);
    } catch (error) {
        return res.status(error.statusCode || 400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = forgotPasswordController;
