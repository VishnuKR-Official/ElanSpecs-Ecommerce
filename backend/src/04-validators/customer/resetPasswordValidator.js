
const { body } = require('express-validator');

const resetPasswordValidator = [
    body('resetToken')
        .notEmpty()
        .withMessage('Password reset token is required.'),

    body('newPassword')
        .notEmpty()
        .withMessage('New password is required.')
        .isLength({ min: 8 })
        .withMessage('Password must contain at least 8 characters.')
        .matches(/[A-Z]/)
        .withMessage('Password must contain an uppercase letter.')
        .matches(/[a-z]/)
        .withMessage('Password must contain a lowercase letter.')
        .matches(/\d/)
        .withMessage('Password must contain a number.')
];

module.exports = resetPasswordValidator;
