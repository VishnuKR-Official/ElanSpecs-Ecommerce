
const { body } = require('express-validator');

const changePasswordValidator = [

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
        .withMessage('Password must contain a number.'),

    body('currentPassword')
        .optional({ values: 'falsy' })
        .isString()
        .withMessage('Current password must be valid.')

];

module.exports = changePasswordValidator;
