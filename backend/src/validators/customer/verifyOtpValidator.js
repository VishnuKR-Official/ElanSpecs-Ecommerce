
const { body } = require('express-validator');

const verifyOtpValidator = [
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
        .matches(/^\d{6}$/)
        .withMessage('OTP must be exactly 6 digits.')
];

module.exports = verifyOtpValidator;
