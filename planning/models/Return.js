const mongoose = require('mongoose');

const returnSchema = new mongoose.Schema({
  orderId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Order', 
    required: true, 
    index: true 
  },
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    index: true 
  },
  returnCode: { 
    type: String, 
    unique: true, 
    required: true 
  }, // e.g., 'RET-2026-0042'
  status: { 
    type: String, 
    enum: ['IN_PROGRESS', 'APPROVED', 'REJECTED', 'REFUNDED'], 
    default: 'IN_PROGRESS' 
  },
  reason: { 
    type: String, 
    required: true 
  },
  detailedNotes: String,
  returnTrackingNumber: String,
  refundAmount: { 
    type: Number, 
    required: true 
  },
  reviewedByAdminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  }
}, { timestamps: true });

module.exports = mongoose.model('Return', returnSchema);
