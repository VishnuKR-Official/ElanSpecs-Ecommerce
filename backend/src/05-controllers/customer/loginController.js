
const loginService = require('../../06-services/customer/loginService');

const loginController = async (req, res) => {
    try {
        const user = await loginService(req.body);

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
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

module.exports = loginController;
