const { body } = require('express-validator');

const resendOtpValidator = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email address is required.')
        .bail()
        .isEmail()
        .withMessage('Please enter a valid email address.')
        .normalizeEmail()
];

module.exports = resendOtpValidator;