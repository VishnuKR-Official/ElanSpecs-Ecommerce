const mongoose = require('mongoose');
const {
    INBOX_REASONS,
    INBOX_REASON_VALUES,
    INBOX_STATUS,
    INBOX_STATUS_VALUES,
    INBOX_PRIORITIES,
    INBOX_SENDER_TYPES
} = require('../constants');

const messageSchema = new mongoose.Schema({
    senderType: {
        type: String,
        enum: Object.values(INBOX_SENDER_TYPES),
        required: true
    },
    senderUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    senderStaff: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        default: null
    },
    body: {
        type: String,
        required: true,
        trim: true
    },
    attachmentUrl: {
        type: String,
        default: null
    }
}, { timestamps: true });

const inboxThreadSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        index: true,
        default: null
    },
    contactDetails: {
        fullName: { type: String, required: true, trim: true },
        email: { type: String, required: true, lowercase: true, trim: true },
        phone: { type: String, default: null, trim: true }
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        default: null
    },
    orderNumber: {
        type: String,
        default: null
    },
    reason: {
        type: String,
        enum: INBOX_REASON_VALUES,
        default: INBOX_REASONS.GENERAL_INQUIRY
    },
    subject: {
        type: String,
        required: true,
        trim: true
    },
    priority: {
        type: String,
        enum: Object.values(INBOX_PRIORITIES),
        default: INBOX_PRIORITIES.NORMAL
    },
    status: {
        type: String,
        enum: INBOX_STATUS_VALUES,
        default: INBOX_STATUS.OPEN,
        index: true
    },
    isResolved: {
        type: Boolean,
        default: false
    },
    isReadByAdmin: {
        type: Boolean,
        default: false,
        index: true
    },
    assignedAdminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        default: null
    },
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
