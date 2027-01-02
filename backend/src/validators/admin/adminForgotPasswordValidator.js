const { body } = require('express-validator');

const adminForgotPasswordValidator = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required.')
        .isEmail()
        .withMessage('Please enter a valid email address.')
        .normalizeEmail()
];

module.exports = adminForgotPasswordValidator;