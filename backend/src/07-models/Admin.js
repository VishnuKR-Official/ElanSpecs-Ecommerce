
const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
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
        trim: true,
        default: ''
    },

    profileImage: {
        type: String,
        default: null
    },

    profileImagePublicId: {
        type: String,
        default: null
    },

    passwordHash: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ["SUPER_ADMIN", "ADMIN"],
        default: "ADMIN"
    },

    status: {
        type: String,
        enum: ["ACTIVE", "BLOCKED"],
        default: "ACTIVE"
    },

    lastLoginAt: {
        type: Date,
        default: null
    },

    lastLogoutAt: {
        type: Date,
        default: null
    },

    tokenVersion: {
        type: Number,
        default: 0
    },

        // Admin login security and temporary lockout
    loginFailedAttempts: {
        type: Number,
        default: 0
    },

    loginLockedUntil: {
        type: Date,
        default: null
    },

    // Admin account recovery
    securityQuestion: {
        type: String,
        trim: true,
        default: null
    },

    securityAnswerHash: {
        type: String,
        default: null
    },

    securityAnswerFailedAttempts: {
        type: Number,
        default: 0
    },

    securityAnswerLockedUntil: {
        type: Date,
        default: null
    },

    // Password recovery OTP and reset session
    passwordReset: {
        otpHash: {
            type: String,
            default: null
        },

        otpExpiresAt: {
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
    }

}, { timestamps: true });

module.exports = mongoose.model("Admin", adminSchema);
