const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema({
  url: { type: String, required: true },
  angle: { type: String, enum: ['FRONT', 'SIDE', '45_DEGREE', 'DETAIL_MACRO'], default: 'FRONT' },
  sortOrder: { type: Number, default: 0 }
});

const productVariantSchema = new mongoose.Schema({
  productId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Product', 
    required: true, 
    index: true 
  },
  sku: { 
    type: String, 
    required: true, 
    unique: true, 
    uppercase: true, 
    trim: true 
  },
  colorName: { 
    type: String, 
    required: true, 
    trim: true 
  },
  hexCode: { 
    type: String, 
    required: true, 
    trim: true 
  },
  frameSize: { 
    type: String, 
    enum: ['Small', 'Medium', 'Wide'], 
    default: 'Medium' 
  },
  // Physical Optical Caliber Sizing Dimensions in mm (NOT prescription data)
  lensWidthMm: { 
    type: Number, 
    required: true 
  },
  bridgeWidthMm: { 
    type: Number, 
    required: true 
  },
  templeLengthMm: { 
    type: Number, 
    required: true 
  },
  weightGrams: { 
    type: Number 
  },
  // Authoritative selling price for this specific colorway / caliber variant
  price: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  stockQuantity: { 
    type: Number, 
    required: true, 
    default: 0, 
    min: 0 
  },
  images: [imageSchema],
  isActive: { 
    type: Boolean, 
    default: true 
  }
}, { timestamps: true });

productVariantSchema.index({ productId: 1, isActive: 1 });

module.exports = mongoose.model('ProductVariant', productVariantSchema);
