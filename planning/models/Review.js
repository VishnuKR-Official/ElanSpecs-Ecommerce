const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  productId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Product', 
    required: true 
  },
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  orderId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Order' 
  },
  rating: { 
    type: Number, 
    min: 1, 
    max: 5, 
    required: true 
  },
  headline: String,
  reviewText: { 
    type: String, 
    required: true 
  },
  isVerifiedBuyer: { 
    type: Boolean, 
    default: true 
  }
}, { timestamps: true });

reviewSchema.index({ productId: 1, rating: -1 });

module.exports = mongoose.model('Review', reviewSchema);
