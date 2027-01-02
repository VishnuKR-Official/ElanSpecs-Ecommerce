
const mongoose = require('mongoose');

const deletedCustomerSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true
    },

    emailHash: {
        type: String,
        required: true,
        index: true
    },

    deletionSource: {
        type: String,
        enum: ['ADMIN', 'CUSTOMER'],
        required: true
    },

    deletedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model(
    'DeletedCustomer',
    deletedCustomerSchema
);
