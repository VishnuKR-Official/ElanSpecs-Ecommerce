const { body } = require('express-validator');

const profileUpdateValidator = [
    body('firstName')
        .trim()
        .notEmpty().withMessage('First name is required.')
        .isLength({ min: 2, max: 50 })
        .withMessage('First name must be between 2 and 50 characters.')
        .matches(/^[\p{L}\s.'-]+$/u)
        .withMessage('First name contains invalid characters.'),

    body('lastName')
        .optional({ values: 'falsy' })
        .trim()
        .isLength({ max: 50 })
        .withMessage('Last name must not exceed 50 characters.')
        .matches(/^[\p{L}\s.'-]+$/u)
        .withMessage('Last name contains invalid characters.'),

    body('phone')
        .optional()
        .trim()
        .notEmpty().withMessage('Phone number cannot be empty.')
        .matches(/^\+?[0-9\s()-]{10,16}$/)
        .withMessage('Enter a valid phone number.'),

    body('defaultFrameFit')
        .optional({ values: 'falsy' })
        .isString()
        .withMessage('Invalid frame fit.')
        .isLength({ max: 30 })
        .withMessage('Frame fit must not exceed 30 characters.'),

    body('defaultCaliber')
        .optional({ values: 'falsy' })
        .isString()
        .withMessage('Invalid caliber.')
        .isLength({ max: 30 })
        .withMessage('Caliber must not exceed 30 characters.')
];

module.exports = profileUpdateValidator;