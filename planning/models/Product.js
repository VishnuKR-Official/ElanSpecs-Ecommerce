const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema({
  sku: { type: String, required: true, uppercase: true },
  colorName: { type: String, required: true },
  hexCode: { type: String, required: true },
  frameSize: { type: String, enum: ['Small', 'Medium', 'Wide'], default: 'Medium' },
  lensWidthMm: { type: Number, required: true },
  bridgeWidthMm: { type: Number, required: true },
  templeLengthMm: { type: Number, required: true },
  weightGrams: Number,
  price: { type: Number, required: true, min: 0 },
  stockQuantity: { type: Number, required: true, default: 0, min: 0 },
  images: [{
    url: { type: String, required: true },
    angle: { type: String, default: 'FRONT' },
    sortOrder: { type: Number, default: 0 }
  }],
  isActive: { type: Boolean, default: true }
});

const productSchema = new mongoose.Schema({
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  brand: { type: String, default: 'ÉLAN Atelier' },
  craftsmanshipStory: String,
  material: { type: String, required: true },
  shape: { 
    type: String, 
    enum: ['ROUND', 'SQUARE', 'RECTANGLE', 'AVIATOR', 'CAT_EYE', 'GEOMETRIC', 'PANTHOS'],
    required: true 
  },
  frameType: { 
    type: String, 
    enum: ['FULL_RIM', 'SEMI_RIMLESS', 'RIMLESS'], 
    required: true 
  },
  gender: { 
    type: String, 
    enum: ['MEN', 'WOMEN', 'UNISEX'], 
    default: 'UNISEX' 
  },
  basePrice: { type: Number, required: true, min: 0 },
  variants: [variantSchema],
  isUnlisted: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

productSchema.index({ categoryId: 1, gender: 1, shape: 1, isUnlisted: 1, isDeleted: 1 });
productSchema.index({ 'variants.sku': 1 });

module.exports = mongoose.model('Product', productSchema);
