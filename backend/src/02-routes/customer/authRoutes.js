
const express = require('express');
const router = express.Router();

// Consolidated customer authentication controller
const authController = require('../../05-controllers/customer/authController');

// Validators
const signupValidator = require('../../04-validators/customer/signupValidator');
const loginValidator = require('../../04-validators/customer/loginValidator');
const verifyOtpValidator = require('../../04-validators/customer/verifyOtpValidator');
const resendOtpValidator = require('../../04-validators/customer/resendOtpValidator');
const forgotPasswordValidator = require('../../04-validators/customer/forgotPasswordValidator');
const verifyPasswordResetOtpValidator = require('../../04-validators/customer/verifyPasswordResetOtpValidator');
const resetPasswordValidator = require('../../04-validators/customer/resetPasswordValidator');
const setupPasswordValidator = require('../../04-validators/customer/setupPasswordValidator');

// Middlewares
const validateRequest = require('../../03-middlewares/validateRequest');
const authMiddleware = require('../../03-middlewares/authMiddleware');

// Other controllers
const presenceController = require('../../05-controllers/customer/presenceController');


// CUSTOMER SIGNUP
router.post(
    '/signup',
    signupValidator,
    validateRequest,
    authController.signup
);

// CUSTOMER LOGIN
router.post(
    '/login',
    loginValidator,
    validateRequest,
    authController.login
);

// CUSTOMER GOOGLE AUTHENTICATION
router.post(
    '/google',
    authController.googleAuth
);

// LINK GOOGLE ACCOUNT
router.post(
    '/google/link',
    authMiddleware,
    authController.linkGoogleAccount
);

// CUSTOMER EMAIL VERIFICATION
router.post(
    '/verify-otp',
    verifyOtpValidator,
    validateRequest,
    authController.verifyOtp
);

// RESEND EMAIL VERIFICATION OTP
router.post(
    '/resend-otp',
    resendOtpValidator,
    validateRequest,
    authController.resendOtp
);

// FORGOT PASSWORD
router.post(
    '/forgot-password',
    forgotPasswordValidator,
    validateRequest,
    authController.forgotPassword
);

// VERIFY PASSWORD RESET OTP
router.post(
    '/verify-reset-otp',
    verifyPasswordResetOtpValidator,
    validateRequest,
    authController.verifyPasswordResetOtp
);

// RESET PASSWORD
router.post(
    '/reset-password',
    resetPasswordValidator,
    validateRequest,
    authController.resetPassword
);

// SET UP PASSWORD FOR ADMIN-CREATED CUSTOMER ACCOUNT
router.post(
    '/setup-password',
    setupPasswordValidator,
    validateRequest,
    authController.setupPassword
); 

// CUSTOMER LOGOUT
router.post(
    '/logout',
    authMiddleware,
    authController.logout
);

// CUSTOMER PRESENCE
router.post(
    '/presence',
    authMiddleware,
    presenceController
);


module.exports = router;
