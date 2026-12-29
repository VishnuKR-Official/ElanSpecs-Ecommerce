
const { body } = require('express-validator');

const addressValidator = [
    body('recipientName')
        .trim()
        .notEmpty().withMessage('Recipient name is required.')
        .isLength({ min: 2, max: 80 })
        .withMessage('Name must be between 2 and 80 characters.')
        .matches(/^[\p{L}\s.'-]+$/u)
        .withMessage('Name contains invalid characters.'),

    body('phone')
        .trim()
        .notEmpty().withMessage('Phone number is required.')
        .matches(/^\+?[0-9\s()-]{10,16}$/)
        .withMessage('Enter a valid phone number.'),

    body('addressLine1')
        .trim()
        .notEmpty().withMessage('House/building and street address are required.')
        .isLength({ max: 150 })
        .withMessage('Address must not exceed 150 characters.'),

    body('addressLine2')
        .optional({ values: 'falsy' })
        .trim()
        .isLength({ max: 150 })
        .withMessage('Address line 2 is too long.'),

    body('landmark')
        .optional({ values: 'falsy' })
        .trim()
        .isLength({ max: 100 })
        .withMessage('Landmark is too long.'),

    body('city')
        .trim()
        .notEmpty().withMessage('City is required.')
        .isLength({ max: 80 }),

    body('state')
        .trim()
        .notEmpty().withMessage('State is required.')
        .isLength({ max: 80 }),

    body('postalCode')
        .trim()
        .notEmpty().withMessage('Postal code is required.')
        .custom((value, { req }) => {
            if (req.body.country === 'India') {
                return /^[1-9][0-9]{5}$/.test(value);
            }
            return /^[A-Za-z0-9\s-]{3,12}$/.test(value);
        })
        .withMessage('Enter a valid postal code.'),

    body('country')
        .optional()
        .trim()
        .notEmpty().withMessage('Country cannot be empty.'),

    body('addressType')
        .optional()
        .isIn(['home', 'office', 'secondary', 'other'])
        .withMessage('Select a valid address type.')
];

module.exports = addressValidator;
