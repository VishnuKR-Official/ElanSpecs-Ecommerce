const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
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
  description: String,
  discountPercentage: { 
    type: Number, 
    default: 0, 
    min: 0, 
    max: 100 
  },
  isListed: { 
    type: Boolean, 
    default: true 
  },
  isFeatured: { 
    type: Boolean, 
    default: false 
  },
  displayOrder: { 
    type: Number, 
    default: 0 
  }
}, { timestamps: true });

categorySchema.index({ isListed: 1, displayOrder: 1 });

module.exports = mongoose.model('Category', categorySchema);
