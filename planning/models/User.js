const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  phone: { type: String, required: true },
  addressLine1: { type: String, required: true },
  addressLine2: String,
  landmark: String,
  city: { type: String, required: true },
  state: { type: String, required: true },
  postalCode: { type: String, required: true },
  country: { type: String, default: 'India' },
  addressType: { type: String, enum: ['HOME', 'WORK', 'OTHER'], default: 'HOME' },
  isDefault: { type: Boolean, default: false }
}, { timestamps: true });

// Dedicated Sub-Schema for Email-based OTP Lifecycle Management
// Accommodates the Figma 30s countdown timer, expiration, and abuse prevention
const otpSchema = new mongoose.Schema({
  codeHash: { 
    type: String, 
    default: null 
  },
  // Exact time when current OTP becomes invalid (5 minutes from generation)
  expiresAt: { 
    type: Date, 
    default: null 
  },
  // Minimum timestamp before client can request next resend (matches Figma 30s timer)
  resendAvailableAt: { 
    type: Date, 
    default: null 
  },
  // Number of times user requested resend in this session (max 3-5 to prevent email spam)
  resendCount: { 
    type: Number, 
    default: 0 
  },
  // Number of wrong guesses entered (locks for 15 mins after 5 wrong attempts)
  failedAttempts: { 
    type: Number, 
    default: 0 
  }
}, { _id: false });

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, unique: true, sparse: true, trim: true },
  passwordHash: { type: String, required: true },
  profileImage: { type: String, default: null },
  googleId: { type: String, unique: true, sparse: true },
  status: { 
    type: String, 
    enum: ['ACTIVE', 'BLOCKED', 'PENDING_VERIFICATION'], 
    default: 'PENDING_VERIFICATION' 
  },
  patronTier: { type: String, default: 'Standard Customer' },
  referralCode: { type: String, unique: true, required: true },
  referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  addresses: [addressSchema],
  otp: otpSchema
}, { timestamps: true });

// Note: email, phone, googleId, and referralCode have unique: true which creates their indexes automatically.

module.exports = mongoose.model('User', userSchema);
