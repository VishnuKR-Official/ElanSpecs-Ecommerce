const mongoose = require('mongoose');

// Single Master Administrator (Store Owner / Master Optician)
// Pre-seeded or initialized with master credentials; manages profile and security from the Admin Profile screen
const adminSchema = new mongoose.Schema({
  fullName: { 
    type: String, 
    required: true, 
    trim: true,
    default: 'Master Optician'
  },
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true, 
    trim: true 
  },
  phone: { 
    type: String,
    trim: true,
    default: null
  },
  passwordHash: { 
    type: String, 
    required: true 
  },
  atelierTitle: { 
    type: String, 
    default: 'Director of Optical Atelier' 
  },
  role: { 
    type: String, 
    enum: ['SUPER_ADMIN'],
    default: 'SUPER_ADMIN',
    immutable: true
  },
  securitySettings: {
    twoFactorEnabled: { type: Boolean, default: false },
    lastPasswordChange: { type: Date, default: Date.now },
    lastLoginAt: Date
  }
}, { timestamps: true });

module.exports = mongoose.model('Admin', adminSchema);
