const { body } = require('express-validator');

const setupPasswordValidator = [
    body('token')
        .trim()
        .notEmpty()
        .withMessage('Account setup token is required.')
        .matches(/^[a-f0-9]{64}$/i)
        .withMessage('Invalid account setup token.'),

    body('newPassword')
        .notEmpty()
        .withMessage('New password is required.')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters.')
        .matches(/[A-Z]/)
        .withMessage('Password must contain an uppercase letter.')
        .matches(/[a-z]/)
        .withMessage('Password must contain a lowercase letter.')
        .matches(/[0-9]/)
        .withMessage('Password must contain a number.')
];

module.exports = setupPasswordValidator;