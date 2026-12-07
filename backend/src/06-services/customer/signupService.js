
// backend/src/06-services/customer/signupService.js

const User = require('../../07-models/User');
const { hashPassword } = require('../../09-utils/password');
const { generateAndSendOTP } = require('./otpService');
const { comparePassword } = require('../../09-utils/password');

const signupService = async (userData) => {
    const {
        firstName,
        lastName,
        email,
        phone,
        password,
        referralCode
    } = userData;

    const normalizedEmail = email.toLowerCase().trim();

    // Check existing email
    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        if (existingUser.status !== 'PENDING_VERIFICATION') {
            const error = new Error(
                'An account with this email already exists.'
            );
            error.statusCode = 409;
            throw error;
        }

        // Check phone ownership if a phone was supplied.
        if (phone) {
            const existingPhone = await User.findOne({
                phone,
                _id: { $ne: existingUser._id }
            });

            if (existingPhone) {
                const error = new Error(
                    'This phone number is already registered.'
                );
                error.statusCode = 409;
                throw error;
            }
        }

        const isPasswordValid = await comparePassword(
            password,
            existingUser.passwordHash
        );

        if (!isPasswordValid) {
            const error = new Error('Invalid email or password.');
            error.statusCode = 401;
            throw error;
        }
        // Reuse the pending account. Do not change its referral.
        await generateAndSendOTP(existingUser);

        return {
            id: existingUser._id,
            firstName: existingUser.firstName,
            lastName: existingUser.lastName,
            email: existingUser.email,
            referralCode: existingUser.referralCode,
            status: existingUser.status,
            welcomeCoupon: null
        };
    }

    // Check duplicate phone
    if (phone) {
        const existingPhone = await User.findOne({ phone });

        if (existingPhone) {
            const error = new Error(
                'This phone number is already registered.'
            );
            error.statusCode = 409;
            throw error;
        }
    }

    // Validate referral code
    let referringUser = null;

    if (referralCode) {
        referringUser = await User.findOne({
            referralCode: referralCode.toUpperCase().trim(),
            status: 'ACTIVE'
        });

        if (!referringUser) {
            const error = new Error('Invalid referral code.');
            error.statusCode = 400;
            throw error;
        }
    }

    const passwordHash = await hashPassword(password);

    // Create customer
    const newUser = await User.create({
        firstName,
        lastName,
        email: normalizedEmail,
        phone: phone || undefined,
        passwordHash,
        referredBy: referringUser ? referringUser._id : null
    });

    // If email delivery fails, the pending account remains.
    // The next signup attempt can reuse this account.
    await generateAndSendOTP(newUser);

    return {
        id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        referralCode: newUser.referralCode,
        status: newUser.status,
        welcomeCoupon: null
    };
};

module.exports = signupService;
