const mongoose = require("mongoose");

// Coupon redemption audit trail
const couponRedemptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    usedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

// Main coupon schema
const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      uppercase: true,
      unique: true,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    couponPurpose: {
      type: String,
      enum: ["GENERAL", "REFERRAL_NEW_USER", "REFERRAL_REFERRER"],
      default: "GENERAL",
      required: true,
    },
    // Referral coupons belong to a specific customer
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    discountType: {
      type: String,
      enum: ["PERCENTAGE", "FLAT_AMOUNT"],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    minOrderValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxDiscountAmount: {
      type: Number,
      min: 0,
    },
    usageLimitPerUser: {
      type: Number,
      default: 1,
      min: 1,
    },
    totalUsageLimit: {
      type: Number,
      min: 1,
    },
    currentUsedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    usedBy: [couponRedemptionSchema],
    startsAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

couponSchema.index({ code: 1, isActive: 1 });
// Prevent duplicate new-user referral rewards
couponSchema.index(
    { assignedTo: 1, referralUserId: 1 },
    {
        unique: true,
        name: 'unique_new_user_referral_reward',
        partialFilterExpression: {
            couponPurpose: 'REFERRAL_NEW_USER'
        }
    }
);

couponSchema.index(
    { assignedTo: 1, referralUserId: 1 },
    {
        unique: true,
        name: 'unique_referrer_referral_reward',
        partialFilterExpression: {
            couponPurpose: 'REFERRAL_REFERRER'
        }
    }
);

module.exports = mongoose.model("Coupon", couponSchema);
