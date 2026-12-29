const { body } = require('express-validator');

const adminVerifySecurityAnswerValidator = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required.')
        .isEmail()
        .withMessage('Please enter a valid email address.')
        .normalizeEmail(),

    body('recoveryToken')
        .trim()
        .notEmpty()
        .withMessage('Recovery session is required.')
        .matches(/^[a-f0-9]{64}$/i)
        .withMessage('Invalid recovery session.'),

    body('answer')
        .trim()
        .notEmpty()
        .withMessage('Security answer is required.')
        .isLength({ max: 200 })
        .withMessage('Security answer is too long.')
];

module.exports = adminVerifySecurityAnswerValidator;