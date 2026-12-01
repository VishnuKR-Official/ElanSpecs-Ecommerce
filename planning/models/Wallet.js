const mongoose = require('mongoose');

const ledgerEntrySchema = new mongoose.Schema({
  amount: { type: Number, required: true },
  transactionType: { 
    type: String, 
    enum: ['ADD_FUNDS', 'ORDER_PAYMENT', 'REFERRAL_REWARD', 'RETURN_REFUND'], 
    required: true 
  },
  referenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  closingBalance: { type: Number, required: true },
  description: String
}, { timestamps: true });

const walletSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    unique: true, 
    required: true 
  },
  currentBalance: { 
    type: Number, 
    required: true, 
    default: 0.00, 
    min: 0 
  },
  ledger: [ledgerEntrySchema]
}, { timestamps: true });

module.exports = mongoose.model('Wallet', walletSchema);
