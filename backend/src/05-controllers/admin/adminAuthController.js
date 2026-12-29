const {
    adminLoginService,
    adminLogoutService,
    requestAdminPasswordResetOtp,
    verifyAdminPasswordResetOtp,
    verifyAdminSecurityAnswer,
    resetAdminPassword
} = require('../../06-services/admin/adminAuthService');

// 1. Admin Login
const adminLoginController = async (req, res) => {
    try {
        const admin = await adminLoginService(req.body);

        res.cookie('adminToken', admin.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000,
            path: '/'
        });

        return res.redirect('/admin/dashboard');

    } catch (error) {
        const statusCode = error.statusCode || 500;

        return res.status(statusCode).render('admin/auth/login', {
            error: error.statusCode
                ? error.message
                : 'Something went wrong. Please try again.',
            email: req.body.email || '',
            cooldownSeconds: error.retryAfterSeconds || 0,
            errorCode: error.code || null
        });
    }
};

// 2. Admin Logout
const adminLogoutController = async (req, res) => {
    try {
        await adminLogoutService(req.admin._id);

        res.clearCookie('adminToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/'
        });

        return res.redirect('/admin/auth/login');

    } catch (error) {
        console.error('Admin logout error:', error);

        res.clearCookie('adminToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/'
        });

        return res.redirect('/admin/auth/login');
    }
};

// 3. Forgot Password
const adminForgotPasswordController = async (req, res) => {
    try {
        const result = await requestAdminPasswordResetOtp(req.body.email);

        return res.status(200).render('admin/auth/verify-otp', {
            email: req.body.email,
            error: null,
            message: result.message,
            expiresInSeconds: result.expiresInSeconds,
            resendAfterSeconds: result.resendAfterSeconds
        });

    } catch (error) {
        return res.status(error.statusCode || 500).render(
            'admin/auth/forgot-password',
            {
                error: error.statusCode
                    ? error.message
                    : 'Something went wrong. Please try again.',
                email: req.body.email || ''
            }
        );
    }
};

// 3b. Resend Reset OTP
const adminResendResetOtpController = async (req, res) => {
    try {
        const result = await requestAdminPasswordResetOtp(req.body.email);

        return res.status(200).render('admin/auth/verify-otp', {
            email: req.body.email,
            error: null,
            message: 'A new recovery OTP has been sent if an account exists.',
            expiresInSeconds: result.expiresInSeconds,
            resendAfterSeconds: result.resendAfterSeconds
        });
    } catch (error) {
        return res.status(error.statusCode || 500).render(
            'admin/auth/verify-otp',
            {
                email: req.body.email || '',
                error: error.statusCode
                    ? error.message
                    : 'Unable to resend OTP. Please try again.',
                message: null,
                expiresInSeconds: null,
                resendAfterSeconds: error.retryAfterSeconds || 0
            }
        );
    }
};

// 4. Verify Reset OTP
const adminVerifyResetOtpController = async (req, res) => {
    try {
        const result = await verifyAdminPasswordResetOtp(
            req.body.email,
            req.body.otp
        );

        return res.render('admin/auth/security-question', {
            email: req.body.email,
            recoveryToken: result.resetToken,
            securityQuestion: result.securityQuestion,
            error: null
        });

    } catch (error) {
        return res.status(error.statusCode || 500).render(
            'admin/auth/verify-otp',
            {
                email: req.body.email || '',
                error: error.statusCode
                    ? error.message
                    : 'Something went wrong. Please try again.',
                message: null,
                expiresInSeconds: null,
                resendAfterSeconds: 0
            }
        );
    }
};

// 5. Verify Security Answer
const adminVerifySecurityAnswerController = async (req, res) => {
    try {
        const result = await verifyAdminSecurityAnswer(
            req.body.email,
            req.body.recoveryToken,
            req.body.answer
        );

        return res.render('admin/auth/reset-password', {
            resetToken: result.resetToken,
            error: null
        });

    } catch (error) {
        return res.status(error.statusCode || 500).render(
            'admin/auth/security-question',
            {
                email: req.body.email || '',
                recoveryToken: req.body.recoveryToken || '',
                securityQuestion: error.securityQuestion || '',
                error: error.statusCode
                    ? error.message
                    : 'Something went wrong. Please try again.'
            }
        );
    }
};

// 6. Reset Password
const adminResetPasswordController = async (req, res) => {
    try {
        await resetAdminPassword(
            req.body.resetToken,
            req.body.newPassword
        );

        return res.render('admin/auth/login', {
            error: null,
            message: 'Password reset successfully. Please sign in with your new password.',
            email: ''
        });

    } catch (error) {
        return res.status(error.statusCode || 500).render(
            'admin/auth/reset-password',
            {
                resetToken: req.body.resetToken || '',
                error: error.statusCode
                    ? error.message
                    : 'Something went wrong. Please try again.'
            }
        );
    }
};

module.exports = {
    adminLoginController,
    adminLogoutController,
    adminForgotPasswordController,
    adminResendResetOtpController,
    adminVerifyResetOtpController,
    adminVerifySecurityAnswerController,
    adminResetPasswordController
};
