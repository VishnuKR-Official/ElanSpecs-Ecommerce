const { body } = require("express-validator");

const signupValidator = [
  body("firstName")
    .trim()
    .notEmpty()
    .withMessage("First name is required.")
    .bail()
    .isLength({ min: 2, max: 30 })
    .withMessage("First name must contain 2–30 characters."),

  body("lastName")
    .trim()
    .notEmpty()
    .withMessage("Last name is required.")
    .bail()
    .isLength({ min: 1, max: 30 })
    .withMessage("Last name must contain 1–30 characters."),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email address is required.")
    .bail()
    .isEmail()
    .withMessage("Please enter a valid email address.")
    .normalizeEmail(),

  body("phone")
    .optional({ values: "falsy" })
    .trim()
    .customSanitizer((value) => {
      const cleaned = value.replace(/[\s-]/g, "");

      return cleaned.startsWith("+91") ? cleaned : `+91${cleaned}`;
    })
    .matches(/^\+91[6-9]\d{9}$/)
    .withMessage("Please enter a valid Indian mobile number."),

    body('referralCode')
    .optional({ values: 'falsy' })
    .trim()
    .toUpperCase()
    .matches(/^ELAN-[A-Z0-9]{8}$/)
    .withMessage('Please enter a valid referral code.'),

  body("password")
    .notEmpty()
    .withMessage("Password is required.")
    .bail()
    .isLength({ min: 8 })
    .withMessage("Password must contain at least 8 characters.")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter.")
    .matches(/[a-z]/)
    .withMessage("Password must contain at least one lowercase letter.")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number."),

  body("confirmPassword")
    .notEmpty()
    .withMessage("Please confirm your password.")
    .bail()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Passwords do not match.");
      }
      return true;
    }),
];

module.exports = signupValidator;
