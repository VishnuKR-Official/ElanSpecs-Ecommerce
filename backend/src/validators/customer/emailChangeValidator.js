const { body } = require('express-validator');

const requestEmailChangeValidator = [
    body('newEmail')
        .trim()
        .notEmpty()
        .withMessage('New email address is required.')
        .isEmail()
        .withMessage('Enter a valid email address.')
        .normalizeEmail()
];

const verifyEmailChangeValidator = [
    body('otp')
        .trim()
        .notEmpty()
        .withMessage('Verification code is required.')
        .isLength({ min: 6, max: 6 })
        .withMessage('Verification code must contain 6 digits.')
        .isNumeric()
        .withMessage('Verification code must contain only digits.')
];

module.exports = {
    requestEmailChangeValidator,
    verifyEmailChangeValidator
};