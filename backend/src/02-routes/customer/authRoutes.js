
const express = require('express');
const router = express.Router();

const signupController = require('../../05-controllers/customer/signupController');
const signupValidator = require('../../04-validators/customer/signupValidator');

const loginController = require('../../05-controllers/customer/loginController');
const loginValidator = require('../../04-validators/customer/loginValidator');

const validateRequest = require('../../03-middlewares/validateRequest');

const verifyOtpController = require('../../05-controllers/customer/verifyOtpController');
const verifyOtpValidator = require('../../04-validators/customer/verifyOtpValidator');

const forgotPasswordController = require('../../05-controllers/customer/forgotPasswordController');
const verifyPasswordResetOtpController = require('../../05-controllers/customer/verifyPasswordResetOtpController');
const resetPasswordController = require('../../05-controllers/customer/resetPasswordController');

const forgotPasswordValidator = require('../../04-validators/customer/forgotPasswordValidator');
const verifyPasswordResetOtpValidator = require('../../04-validators/customer/verifyPasswordResetOtpValidator');
const resetPasswordValidator = require('../../04-validators/customer/resetPasswordValidator');


// Customer signup
router.post(
    '/signup',
    signupValidator,
    validateRequest,
    signupController
);

// Customer login
router.post(
    '/login',
    loginValidator,
    validateRequest,
    loginController
);

// Customer email verification
router.post(
    '/verify-otp',
    verifyOtpValidator,
    validateRequest,
    verifyOtpController
);

router.post('/forgot-password', forgotPasswordValidator, validateRequest, forgotPasswordController);

router.post('/verify-reset-otp', verifyPasswordResetOtpValidator, validateRequest, verifyPasswordResetOtpController);

router.post('/reset-password', resetPasswordValidator, validateRequest, resetPasswordController);

module.exports = router;
