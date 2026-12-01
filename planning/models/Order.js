const mongoose = require('mongoose');

const orderItemSnapshotSchema = new mongoose.Schema({
  productId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Product' 
  },
  variantId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ProductVariant' 
  },
  productName: { 
    type: String, 
    required: true 
  },
  variantSku: { 
    type: String, 
    required: true 
  },
  colorName: { 
    type: String, 
    required: true 
  },
  frameSize: { 
    type: String, 
    required: true 
  },
  lensWidthMm: Number,
  bridgeWidthMm: Number,
  templeLengthMm: Number,
  unitPrice: { 
    type: Number, 
    required: true 
  },
  quantity: { 
    type: Number, 
    required: true, 
    min: 1 
  },
  totalPrice: { 
    type: Number, 
    required: true 
  }
});

const orderSchema = new mongoose.Schema({
  orderNumber: { 
    type: String, 
    unique: true, 
    required: true 
  }, // e.g. 'ELN-2026-10459'
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  appliedCouponId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Coupon', 
    default: null 
  },
  shippingAddress: {
    fullName: String,
    phone: String,
    addressLine1: String,
    addressLine2: String,
    landmark: String,
    city: String,
    state: String,
    postalCode: String,
    country: String
  },
  items: [orderItemSnapshotSchema],
  pricing: {
    subtotal: { type: Number, required: true },
    couponDiscount: { type: Number, default: 0 },
    offerDiscount: { type: Number, default: 0 },
    walletDebit: { type: Number, default: 0 },
    shippingFee: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true }
  },
  status: {
    type: String,
    enum: ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
    default: 'PENDING'
  },
  cancellationReason: String,
  payment: {
    gateway: { type: String, enum: ['RAZORPAY', 'STRIPE', 'WALLET', 'COD'] },
    transactionId: String,
    status: { type: String, enum: ['PENDING', 'SUCCESSFUL', 'FAILED', 'REFUNDED'], default: 'PENDING' },
    paidAt: Date
  },
  estimatedDeliveryDate: Date,
  deliveredAt: Date
}, { timestamps: true });

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
