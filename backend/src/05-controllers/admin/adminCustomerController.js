const {
    getCustomerOverview,
    getCustomers,
    updateCustomerStatus,
    createCustomer
} = require('../../06-services/admin/adminCustomerService');

const {
    deleteCustomerAccount
} = require('../../06-services/customer/profileService');

const adminCustomerController = async (req, res, next) => {
    try {
        const search = typeof req.query.search === 'string'
            ? req.query.search
            : '';

        const status = typeof req.query.status === 'string'
            ? req.query.status
            : '';

        const page = req.query.page || 1;

        const [overview, customerData] = await Promise.all([
            getCustomerOverview(),
            getCustomers({
                search,
                status,
                page,
                limit: 10
            })
        ]);

        return res.render('admin/customers/index', {
            admin: req.admin,
            overview,
            customers: customerData.customers,
            pagination: customerData,
            filters: { search, status }
        });

    } catch (error) {
        next(error);
    }
};

// Block or unblock a customer account
const changeCustomerStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!/^[0-9a-fA-F]{24}$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid customer ID.'
            });
        }

        if (!['ACTIVE', 'BLOCKED'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid customer status.'
            });
        }

        await updateCustomerStatus(id, status);

        return res.json({
            success: true,
            message: status === 'BLOCKED'
                ? 'Customer blocked successfully.'
                : 'Customer unblocked successfully.'
        });

    } catch (error) {
        next(error);
    }
};
// Permanently delete a customer account
const removeCustomer = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^[0-9a-fA-F]{24}$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid customer ID.'
            });
        }

        await deleteCustomerAccount(id, 'ADMIN');

        return res.json({
            success: true,
            message: 'Customer account deleted successfully.'
        });

    } catch (error) {
        next(error);
    }
};

const createCustomerHandler = async (req, res) => {
    try {
        const customer = await createCustomer({
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            email: req.body.email,
            phone: req.body.phone
        });

        return res.status(201).json({
            success: true,
            message: 'Customer created successfully. Verification OTP sent to their email.',
            customer
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Unable to create customer.'
        });
    }
};


// Return live presence information for the currently displayed customers
const getCustomerPresence = async (req, res, next) => {
    try {
        const search = typeof req.query.search === 'string'
            ? req.query.search
            : '';

        const status = typeof req.query.status === 'string'
            ? req.query.status
            : '';

        const page = req.query.page || 1;

        const customerData = await getCustomers({
            search,
            status,
            page,
            limit: 10
        });

        res.set('Cache-Control', 'no-store');

        return res.status(200).json({
            success: true,
            data: customerData.customers.map(customer => ({
                id: customer._id,
                lastSeenAt: customer.lastSeenAt,
                status: customer.status
            }))
        });

    } catch (error) {
        next(error);
    }
};
module.exports = {
    list: adminCustomerController,
    getCustomerPresence,
    changeCustomerStatus,
    removeCustomer,
    createCustomerHandler
};
