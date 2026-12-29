const { body } = require('express-validator');

const adminLoginValidator = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required.')
        .isEmail()
        .withMessage('Please enter a valid email address.')
        .normalizeEmail(),

    body('password')
        .notEmpty()
        .withMessage('Password is required.')
];

module.exports = adminLoginValidator;