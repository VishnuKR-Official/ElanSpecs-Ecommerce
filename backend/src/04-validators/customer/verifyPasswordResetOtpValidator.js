
const { body } = require('express-validator');

const verifyPasswordResetOtpValidator = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required.')
        .isEmail()
        .withMessage('Please enter a valid email address.')
        .normalizeEmail(),

    body('otp')
        .trim()
        .matches(/^\d{6}$/)
        .withMessage('Please enter a valid 6-digit OTP.')
];

module.exports = verifyPasswordResetOtpValidator;
