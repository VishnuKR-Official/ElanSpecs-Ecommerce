const { updateCustomerPresence } = require('../../06-services/customer/presenceService');

const presenceController = async (req, res) => {
    try {
        await updateCustomerPresence(req.user.id);

        return res.status(200).json({
            success: true
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Unable to update customer presence.'
        });
    }
};

module.exports = presenceController;