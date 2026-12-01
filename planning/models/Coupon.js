const mongoose = require('mongoose');

// Dedicated sub-schema for coupon redemption audit trail
const couponRedemptionSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  orderId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Order', 
    required: true 
  },
  usedAt: { 
    type: Date, 
    default: Date.now 
  }
}, { _id: false });

const couponSchema = new mongoose.Schema({
  code: { type: String, uppercase: true, unique: true, required: true, trim: true },
  description: String,
  discountType: { type: String, enum: ['PERCENTAGE', 'FLAT_AMOUNT'], required: true },
  discountValue: { type: Number, required: true },
  minOrderValue: { type: Number, default: 0 },
  maxDiscountAmount: Number,
  usageLimitPerUser: { type: Number, default: 1 },
  totalUsageLimit: Number,
  currentUsedCount: { type: Number, default: 0 },
  usedBy: [couponRedemptionSchema],
  startsAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

couponSchema.index({ code: 1, isActive: 1 });

module.exports = mongoose.model('Coupon', couponSchema);
