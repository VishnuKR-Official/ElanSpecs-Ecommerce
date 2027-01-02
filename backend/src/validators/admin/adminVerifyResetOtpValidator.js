const { body } = require('express-validator');

const adminVerifyResetOtpValidator = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required.')
        .isEmail()
        .withMessage('Please enter a valid email address.')
        .normalizeEmail(),

    body('otp')
        .trim()
        .notEmpty()
        .withMessage('OTP is required.')
        .isLength({ min: 6, max: 6 })
        .withMessage('OTP must contain exactly 6 digits.')
        .isNumeric()
        .withMessage('OTP must contain only numbers.')
];

module.exports = adminVerifyResetOtpValidator;