const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema({
  offerName: { 
    type: String, 
    required: true, 
    trim: true 
  },
  targetType: { 
    type: String, 
    enum: ['ALL', 'CATEGORY', 'PRODUCT'], 
    default: 'ALL' 
  },
  targetCategory: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Category' 
  },
  targetProduct: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Product' 
  },
  discountType: { 
    type: String, 
    enum: ['PERCENTAGE', 'FLAT_AMOUNT'], 
    required: true 
  },
  discountValue: { 
    type: Number, 
    required: true 
  },
  startsAt: { 
    type: Date, 
    required: true 
  },
  expiresAt: { 
    type: Date, 
    required: true 
  },
  isActive: { 
    type: Boolean, 
    default: true 
  }
}, { timestamps: true });

module.exports = mongoose.model('Offer', offerSchema);
