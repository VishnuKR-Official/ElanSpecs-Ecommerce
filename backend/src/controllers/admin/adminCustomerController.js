const {
    getCustomerOverview,
    getCustomers,
    updateCustomerStatus,
    createCustomer
} = require('../../services/admin/adminCustomerService');
const {
    USER_STATUS,
    ADMIN_MANAGEABLE_STATUSES,
    PAGINATION,
    REGEX
} = require('../../constants');

const adminCustomerController = async (req, res, next) => {
    try {
        const search = typeof req.query.search === 'string'
            ? req.query.search
            : '';

        const status = typeof req.query.status === 'string'
            ? req.query.status
            : '';

        const page = req.query.page || PAGINATION.DEFAULT_PAGE;

        const [overview, customerData] = await Promise.all([
            getCustomerOverview(),
            getCustomers({
                search,
                status,
                page,
                limit: PAGINATION.DEFAULT_LIMIT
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

        if (!REGEX.OBJECT_ID.test(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid customer ID.'
            });
        }

        if (!ADMIN_MANAGEABLE_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid customer status.'
            });
        }

        await updateCustomerStatus(id, status);

        return res.json({
            success: true,
            message: status === USER_STATUS.BLOCKED
                ? 'Customer blocked successfully.'
                : 'Customer unblocked successfully.'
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

        const page = req.query.page || PAGINATION.DEFAULT_PAGE;

        const customerData = await getCustomers({
            search,
            status,
            page,
            limit: PAGINATION.DEFAULT_LIMIT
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
    createCustomerHandler
};
