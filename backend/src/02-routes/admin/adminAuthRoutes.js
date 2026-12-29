const express = require('express');
const { validationResult } = require('express-validator');
const { rateLimit } = require('express-rate-limit');

const router = express.Router();
// Admin login IP-based rate limiter
const adminLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,

    handler: (req, res) => {
        return res.status(429).render('admin/auth/login', {
            error: 'Too many login requests. Please try again after 15 minutes.',
            email: req.body.email || '',
            cooldownSeconds: 15 * 60,
            errorCode: 'ADMIN_IP_RATE_LIMITED'
        });
    }
});

// Controllers
// Consolidated Admin Authentication Controller
const {
    adminLoginController,
    adminLogoutController,
    adminForgotPasswordController,
    adminResendResetOtpController,
    adminVerifyResetOtpController,
    adminVerifySecurityAnswerController,
    adminResetPasswordController
} = require('../../05-controllers/admin/adminAuthController');
const adminAuthMiddleware = require('../../03-middlewares/adminAuthMiddleware');
const {
    noCache,
    redirectIfAdminAuthenticated
} = require('../../03-middlewares/sessionCacheMiddleware');

router.use(noCache);

// Validators
const adminLoginValidator = require('../../04-validators/admin/adminLoginValidator');
const adminForgotPasswordValidator = require('../../04-validators/admin/adminForgotPasswordValidator');
const adminVerifyResetOtpValidator = require('../../04-validators/admin/adminVerifyResetOtpValidator');
const adminVerifySecurityAnswerValidator = require('../../04-validators/admin/adminVerifySecurityAnswerValidator');
const adminResetPasswordValidator = require('../../04-validators/admin/adminResetPasswordValidator');

// Reusable validation handler
const validateRequest = (view, extraData = {}) => {
    return (req, res, next) => {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(422).render(view, {
                ...extraData,
                email: req.body.email || '',
                recoveryToken: req.body.recoveryToken || '',
                resetToken: req.body.resetToken || '',
                error: errors.array()[0].msg,
                message: null
            });
        }

        next();
    };
};

// Admin login
router.get('/login', redirectIfAdminAuthenticated, (req, res) => {
    res.render('admin/auth/login', {
        error: null,
        email: ''
    });
});

router.post(
    '/login',
    adminLoginLimiter,
    adminLoginValidator,
    validateRequest('admin/auth/login'),
    adminLoginController
);

// Forgot password
router.get('/forgot-password', redirectIfAdminAuthenticated, (req, res) => {
    res.render('admin/auth/forgot-password', {
        error: null,
        email: ''
    });
});

router.post(
    '/forgot-password',
    adminForgotPasswordValidator,
    validateRequest('admin/auth/forgot-password'),
    adminForgotPasswordController
);

// Verify OTP
router.post(
    '/verify-otp',
    adminVerifyResetOtpValidator,
    validateRequest('admin/auth/verify-otp'),
    adminVerifyResetOtpController
);

// Resend OTP
router.post(
    '/resend-otp',
    adminForgotPasswordValidator,
    validateRequest('admin/auth/verify-otp'),
    adminResendResetOtpController
);

// Verify security answer
router.post(
    '/verify-security-answer',
    adminVerifySecurityAnswerValidator,
    validateRequest('admin/auth/security-question'),
    adminVerifySecurityAnswerController
);

// Reset password
router.post(
    '/reset-password',
    adminResetPasswordValidator,
    validateRequest('admin/auth/reset-password'),
    adminResetPasswordController
);

// Admin logout
router.post('/logout', adminAuthMiddleware, adminLogoutController);

module.exports = router;