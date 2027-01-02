const User = require('../../models/User');

const updateCustomerPresence = async (userId) => {
    await User.findByIdAndUpdate(userId, {
        $set: {
            lastSeenAt: new Date()
        }
    });
};

module.exports = { updateCustomerPresence };