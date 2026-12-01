const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Product', 
    required: true 
  },
  variantId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ProductVariant', 
    required: true 
  },
  variantSku: { 
    type: String, 
    required: true 
  },
  quantity: { 
    type: Number, 
    required: true, 
    default: 1, 
    min: 1 
  },
  addedAt: { 
    type: Date, 
    default: Date.now 
  }
});

const cartSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    unique: true, 
    required: true 
  },
  items: [cartItemSchema],
  appliedCouponId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Coupon', 
    default: null 
  }
}, { timestamps: true });

module.exports = mongoose.model('Cart', cartSchema);
