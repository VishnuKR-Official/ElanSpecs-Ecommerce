const { body } = require('express-validator');

const adminCreateCustomerValidator = [
    body('firstName')
        .trim()
        .notEmpty()
        .withMessage('First name is required.')
        .isLength({ min: 2, max: 30 })
        .withMessage('First name must be between 2 and 30 characters.'),

    body('lastName')
        .trim()
        .notEmpty()
        .withMessage('Last name is required.')
        .isLength({ min: 1, max: 30 })
        .withMessage('Last name must be between 1 and 30 characters.'),

    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required.')
        .isEmail()
        .withMessage('Please enter a valid email address.')
        .normalizeEmail(),

    body('phone')
        .trim()
        .notEmpty()
        .withMessage('Phone number is required.')
        .matches(/^[6-9]\d{9}$/)
        .withMessage('Please enter a valid 10-digit Indian mobile number.')
];

module.exports = adminCreateCustomerValidator;