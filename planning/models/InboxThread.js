const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  senderType: { 
    type: String, 
    enum: ['USER', 'STAFF'], 
    required: true 
  },
  senderUser: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  senderStaff: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Admin' 
  },
  body: { 
    type: String, 
    required: true 
  },
  attachmentUrl: {
    type: String,
    default: null
  }
}, { timestamps: true });

const inboxThreadSchema = new mongoose.Schema({
  // Registered customer link (optional if guest inquiry from contact us page)
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    index: true,
    default: null
  },
  // Submitter details captured from Contact Us form
  contactDetails: {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: null }
  },
  // Inquiries can link to an order or frame
  orderId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Order',
    default: null
  },
  orderNumber: {
    type: String,
    default: null
  },
  // Inquiry category / reason matching Contact Us dropdown
  reason: {
    type: String,
    enum: [
      'ORDER_STATUS',
      'RETURN_EXCHANGE',
      'BESPOKE_ALLOCATION',
      'BESPOKE_CONSULTATION',
      'AUTHENTICITY_VERIFICATION',
      'GENERAL_INQUIRY'
    ],
    default: 'GENERAL_INQUIRY'
  },
  subject: { 
    type: String, 
    required: true,
    trim: true
  },
  // Priority selector pills from Contact Us form
  priority: {
    type: String,
    enum: ['NORMAL', 'HIGH', 'URGENT'],
    default: 'NORMAL'
  },
  // Thread resolution & workflow status matching Admin Inbox filter tabs
  status: {
    type: String,
    enum: ['OPEN', 'PENDING_VERIFICATION', 'RESOLVED', 'CLOSED'],
    default: 'OPEN',
    index: true
  },
  isResolved: { 
    type: Boolean, 
    default: false 
  },
  // Staff member assigned to triage this ticket (Ref to AdminStaff)
  assignedAdminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  // Staff member who approved/resolved this ticket
  resolvedByAdminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  messages: [messageSchema]
}, { timestamps: true });

inboxThreadSchema.index({ status: 1, priority: 1, updatedAt: -1 });
inboxThreadSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('InboxThread', inboxThreadSchema);
