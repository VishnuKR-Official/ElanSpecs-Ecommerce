const {
    loginService,
    logoutService,
    signupService,
    googleAuthService,
    linkGoogleAccountService,
    resendOtpService,
    requestPasswordResetOtp,
    verifyOtpService,
    verifyPasswordResetOtp: verifyPasswordResetOtpService,
    resetPassword,
    setupPassword
} = require('../../services/customer/authService');

// CUSTOMER LOGIN
const login = async (req, res) => {
    try {
        const user = await loginService(req.body);

        res.cookie('customerToken', user.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000,
            path: '/'
        });

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            data: user
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            code: error.code || 'LOGIN_FAILED',
            message: error.statusCode
                ? error.message
                : 'Something went wrong. Please try again.'
        });
    }
};


// CUSTOMER LOGOUT
const logout = async (req, res) => {
    try {
        await logoutService(req.user.id);

        res.clearCookie('customerToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/'
        });

        return res.status(200).json({
            success: true,
            message: 'Logged out successfully.'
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


// CUSTOMER SIGNUP
const signup = async (req, res) => {
    try {
        const user = await signupService(req.body);

        return res.status(201).json({
            success: true,
            message: 'Account created successfully. Please verify your email.',
            data: user
        });

    } catch (error) {
        console.error('SIGNUP ERROR:', error);

        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern || {})[0];

            return res.status(409).json({
                success: false,
                message: field === 'phone'
                    ? 'This phone number is already registered.'
                    : 'An account with this email already exists.'
            });
        }

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Something went wrong. Please try again.'
        });
    }
};


// CUSTOMER GOOGLE AUTHENTICATION
const googleAuth = async (req, res) => {
    try {
        const { credential, reactivate } = req.body;

        const user = await googleAuthService(credential, Boolean(reactivate));

        res.cookie('customerToken', user.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000,
            path: '/'
        });

        return res.status(200).json({
            success: true,
            message: 'Google Sign-In successful.',
            data: user
        });

    } catch (error) {
        console.error('GOOGLE AUTH ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            code: error.code || 'GOOGLE_AUTH_FAILED',
            message: error.statusCode
                ? error.message
                : 'Google Sign-In failed. Please try again.'
        });
    }
};


// LINK GOOGLE ACCOUNT
const linkGoogleAccount = async (req, res) => {
    try {
        const result = await linkGoogleAccountService(
            req.user.id,
            req.body.credential
        );

        return res.status(200).json({
            success: true,
            message: 'Google account linked successfully.',
            data: result
        });

    } catch (error) {
        console.error('GOOGLE ACCOUNT LINK ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to link Google account. Please try again.'
        });
    }
};


// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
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


// RESEND OTP
const resendOtp = async (req, res) => {
    try {
        const result = await resendOtpService(req.body.email);

        return res.status(200).json({
            success: true,
            message: result.message
        });

    } catch (error) {
        console.error('RESEND OTP ERROR:', error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to resend OTP. Please try again.'
        });
    }
};


// VERIFY CUSTOMER EMAIL OTP
const verifyOtp = async (req, res) => {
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


// VERIFY PASSWORD RESET OTP
const verifyPasswordResetOtp = async (req, res) => {
    try {
        const result = await verifyPasswordResetOtpService(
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


// RESET PASSWORD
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

// SET UP PASSWORD FOR ADMIN-CREATED CUSTOMER ACCOUNT
const setupPasswordController = async (req, res) => {
    try {
        const result = await setupPassword(
            req.body.token,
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
module.exports = {
    login,
    logout,
    signup,
    googleAuth,
    linkGoogleAccount,
    forgotPassword,
    resendOtp,
    verifyOtp,
    verifyPasswordResetOtp,
    resetPassword: resetPasswordController,
    setupPassword: setupPasswordController
};
