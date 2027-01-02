
const mongoose = require('mongoose');
const crypto = require('crypto');
const {
    USER_STATUS,
    USER_STATUS_VALUES,
    ADDRESS_TYPES
} = require('../constants');

// Address sub-schema
const addressSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true,
        trim: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    addressLine1: {
        type: String,
        required: true,
        trim: true
    },
    addressLine2: String,
    landmark: String,
    city: {
        type: String,
        required: true,
        trim: true
    },
    state: {
        type: String,
        required: true,
        trim: true
    },
    postalCode: {
        type: String,
        required: true,
        trim: true
    },
    country: {
        type: String,
        default: 'India'
    },
    addressType: {
        type: String,
        enum: Object.values(ADDRESS_TYPES),
        default: ADDRESS_TYPES.HOME
    },
    isDefault: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

// OTP lifecycle sub-schema
const otpSchema = new mongoose.Schema({
    codeHash: {
        type: String,
        default: null
    },
    expiresAt: {
        type: Date,
        default: null
    },
    resendAvailableAt: {
        type: Date,
        default: null
    },
    resendCount: {
        type: Number,
        default: 0
    },
    failedAttempts: {
        type: Number,
        default: 0
    },
    lockedUntil: {
        type: Date,
        default: null
    }
}, { _id: false });


const passwordResetOtpSchema = new mongoose.Schema({
    codeHash: {
        type: String,
        default: null
    },
    expiresAt: {
        type: Date,
        default: null
    },
    resendAvailableAt: {
        type: Date,
        default: null
    },
    resendCount: {
        type: Number,
        default: 0
    },
    failedAttempts: {
        type: Number,
        default: 0
    },
    lockedUntil: {
        type: Date,
        default: null
    },
    resetTokenHash: {
        type: String,
        default: null
    },
    resetTokenExpiresAt: {
        type: Date,
        default: null
    }
}, { _id: false });

// Admin-created customer account setup
const accountSetupSchema = new mongoose.Schema({
    isRequired: {
        type: Boolean,
        default: false
    },
    tokenHash: {
        type: String,
        default: null
    },
    tokenExpiresAt: {
        type: Date,
        default: null
    },
    emailVerifiedAt: {
        type: Date,
        default: null
    }
}, { _id: false });

const emailChangeOtpSchema = new mongoose.Schema({
    newEmail: {
        type: String,
        default: null,
        lowercase: true,
        trim: true
    },
    codeHash: {
        type: String,
        default: null
    },
    expiresAt: {
        type: Date,
        default: null
    },
    resendAvailableAt: {
        type: Date,
        default: null
    },
    resendCount: {
        type: Number,
        default: 0
    },
    failedAttempts: {
        type: Number,
        default: 0
    },
    lockedUntil: {
        type: Date,
        default: null
    }
}, { _id: false });

// Main User schema
const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        default: '',
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        unique: true,
        sparse: true,
        trim: true,
        set: value => value === '' ? undefined : value
    },
    passwordHash: {
        type: String,
        default: null
    },
    profileImage: {
        type: String,
        default: null
    },
    profileImagePublicId: {
        type: String,
        default: null
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true
    },
    status: {
        type: String,
        enum: USER_STATUS_VALUES,
        default: USER_STATUS.PENDING_VERIFICATION
    },
    deactivatedAt: {
        type: Date,
        default: null
    },
    lastLoginAt: {
        type: Date,
        default: null
    },
    lastLogoutAt: {
        type: Date,
        default: null
    },
    lastSeenAt: {
        type: Date,
        default: null
    },
    tokenVersion: {
        type: Number,
        default: 0
    },
    patronTier: {
        type: String,
        default: 'Standard Customer'
    },
    defaultFrameFit: {
        type: String,
        default: ''
    },
    defaultCaliber: {
        type: String,
        default: ''
    },
    referralCode: {
        type: String,
        unique: true,
        required: true
    },
    referredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    referralRewardsIssuedAt: {
        type: Date,
        default: null
    },
    addresses: [addressSchema],

    otp: {
        type: otpSchema,
        default: () => ({})
    },

    passwordResetOtp: {
        type: passwordResetOtpSchema,
        default: () => ({})
    },
    accountSetup: {
        type: accountSetupSchema,
        default: () => ({})
    },
    emailChangeOtp: {
        type: emailChangeOtpSchema,
        default: () => ({})
    },

}, { timestamps: true });

// Automatically generate a referral code
userSchema.pre('validate', function () {
    if (!this.referralCode) {
        this.referralCode = `ELAN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    }
});



module.exports = mongoose.model('User', userSchema);
