const { body } = require('express-validator');

const adminResetPasswordValidator = [
    body('resetToken')
        .trim()
        .notEmpty()
        .withMessage('Password reset session is required.')
        .matches(/^[a-f0-9]{64}$/i)
        .withMessage('Invalid password reset session.'),

    body('newPassword')
        .notEmpty()
        .withMessage('New password is required.')
        .isLength({ min: 8, max: 128 })
        .withMessage('Password must contain between 8 and 128 characters.'),

    body('confirmPassword')
        .notEmpty()
        .withMessage('Please confirm your password.')
        .custom((value, { req }) => {
            if (value !== req.body.newPassword) {
                throw new Error('Passwords do not match.');
            }

            return true;
        })
];

module.exports = adminResetPasswordValidator;