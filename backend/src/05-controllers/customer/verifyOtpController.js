
const verifyOtpService = require('../../06-services/customer/verifyOtpService');

const verifyOtpController = async (req, res) => {
    try {
        const user = await verifyOtpService(req.body);

        return res.status(200).json({
            success: true,
            message: 'Email verified successfully. You can now log in.',
            data: user
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Something went wrong. Please try again.'
        });
    }
};

module.exports = verifyOtpController;
