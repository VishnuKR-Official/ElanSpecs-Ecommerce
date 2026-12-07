
const { resetPassword } = require('../../06-services/customer/resetPasswordService');

const resetPasswordController = async (req, res) => {
    try {
        const result = await resetPassword(
            req.body.resetToken,
            req.body.newPassword
        );

        return res.status(200).json(result);
    } catch (error) {
        return res.status(error.statusCode || 400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = resetPasswordController;
