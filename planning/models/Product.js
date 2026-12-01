const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  categoryId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Category', 
    required: true, 
    index: true 
  },
  name: { 
    type: String, 
    required: true, 
    trim: true 
  },
  slug: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true, 
    trim: true 
  },
  brand: { 
    type: String, 
    default: 'ÉLAN Atelier' 
  },
  craftsmanshipStory: { 
    type: String 
  },
  material: { 
    type: String, 
    required: true 
  },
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
  // Default / starting base price for catalog display before specific variant selection
  basePrice: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  isUnlisted: { 
    type: Boolean, 
    default: false 
  },
  isDeleted: { 
    type: Boolean, 
    default: false 
  }
}, { timestamps: true });

// Compound indexes for storefront search & filters
productSchema.index({ categoryId: 1, gender: 1, shape: 1, isUnlisted: 1, isDeleted: 1 });

module.exports = mongoose.model('Product', productSchema);
