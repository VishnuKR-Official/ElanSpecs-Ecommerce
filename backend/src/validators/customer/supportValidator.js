const { body } = require('express-validator');
const { INBOX_REASON_VALUES, INBOX_PRIORITIES } = require('../../constants');

const supportRequestValidator = [
    body('fullName')
        .optional({ values: 'falsy' })
        .trim()
        .isLength({ max: 100 })
        .withMessage('Name must be 100 characters or fewer.'),

    body('email')
        .trim()
        .notEmpty()
        .withMessage('Please enter your email address.')
        .isEmail()
        .withMessage('Please enter a valid email address.')
        .normalizeEmail(),

    body('reason')
        .trim()
        .notEmpty()
        .withMessage('Please select a reason for contacting us.')
        .isIn(INBOX_REASON_VALUES)
        .withMessage('Please select a valid support reason.'),

    body('priority')
        .optional({ values: 'falsy' })
        .trim()
        .isIn(Object.values(INBOX_PRIORITIES))
        .withMessage('Please select a valid priority level.'),

    body('message')
        .trim()
        .notEmpty()
        .withMessage('Please enter your message.')
        .isLength({ min: 5, max: 2000 })
        .withMessage('Message must be between 5 and 2000 characters.')
];

module.exports = supportRequestValidator;
