
const crypto = require('crypto');
const User = require('../../07-models/User');
const { sendEmail } = require('../shared/emailService');

const getCustomerOverview = async () => {
    const [
        totalCustomers,
        activeCustomers,
        blockedCustomers,
        pendingCustomers,
        newCustomers
    ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ status: 'ACTIVE' }),
        User.countDocuments({ status: 'BLOCKED' }),
        User.countDocuments({ status: 'PENDING_VERIFICATION' }),
        User.countDocuments({
            createdAt: {
                $gte: new Date(new Date().setDate(new Date().getDate() - 30))
            }
        })
    ]);

    return {
        totalCustomers,
        activeCustomers,
        blockedCustomers,
        pendingCustomers,
        newCustomers
    };
};

const getCustomers = async ({
    search = '',
    status = '',
    page = 1,
    limit = 10
} = {}) => {
    const filter = {};

    if (status && ['ACTIVE', 'BLOCKED', 'PENDING_VERIFICATION'].includes(status)) {
        filter.status = status;
    }

    if (search.trim()) {
        const searchRegex = new RegExp(
            search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
            'i'
        );

        filter.$or = [
            { firstName: searchRegex },
            { lastName: searchRegex },
            { email: searchRegex },
            { phone: searchRegex },
            { referralCode: searchRegex }
        ];
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 10));

    const [customers, totalCustomers] = await Promise.all([
        User.find(filter)
            .select(`
    firstName
    lastName
    email
    phone
    status
    patronTier
    profileImage
    createdAt
    lastLoginAt
    lastLogoutAt
    lastSeenAt
`)
            .sort({ createdAt: -1 })
            .skip((currentPage - 1) * pageSize)
            .limit(pageSize)
            .lean(),

        User.countDocuments(filter)
    ]);

    return {
        customers,
        totalCustomers,
        currentPage,
        totalPages: Math.ceil(totalCustomers / pageSize),
        pageSize
    };
};

const updateCustomerStatus = async (customerId, newStatus) => {
    if (!['ACTIVE', 'BLOCKED'].includes(newStatus)) {
        const error = new Error('Invalid customer status.');
        error.statusCode = 400;
        throw error;
    }

    const customer = await User.findById(customerId);

    if (!customer) {
        const error = new Error('Customer not found.');
        error.statusCode = 404;
        throw error;
    }

    if (customer.status === 'PENDING_VERIFICATION') {
        const error = new Error(
            'Pending verification accounts cannot be blocked or unblocked using this action.'
        );
        error.statusCode = 400;
        throw error;
    }

    customer.status = newStatus;

    // Invalidate all previously issued customer JWTs when account access changes.
    customer.tokenVersion += 1;

    if (newStatus === 'BLOCKED') {
        customer.lastLogoutAt = new Date();
    }

    await customer.save();

    return customer;
};

const createCustomer = async ({
    firstName,
    lastName,
    email,
    phone
}) => {
    const normalizedEmail = email.trim().toLowerCase();

    const normalizedPhone = phone.replace(/[\s-]/g, '');

    const existingCustomer = await User.findOne({
        $or: [
            { email: normalizedEmail },
            { phone: normalizedPhone }
        ]
    });

    if (existingCustomer) {
        const error = new Error(
            existingCustomer.email === normalizedEmail
                ? 'A customer with this email already exists.'
                : 'This phone number is already registered.'
        );
        error.statusCode = 409;
        throw error;
    }

    const setupToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto
        .createHash('sha256')
        .update(setupToken)
        .digest('hex');
    const tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const customer = await User.create({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail,
        phone: normalizedPhone,
        passwordHash: null,
        status: 'PENDING_VERIFICATION',
        accountSetup: {
            isRequired: true,
            tokenHash,
            tokenExpiresAt
        }
    });

    const setupUrl = `${process.env.APP_URL}/set-password?token=${setupToken}`;

    await sendEmail({
        to: customer.email,
        subject: 'Set up your ELAN Specs account',
        text: `Welcome to ELAN Specs! Your account has been created. Verify your email and set your password using this link: ${setupUrl}. This link expires in 24 hours.`,
        html: `
            <h2>Welcome to ELAN Specs!</h2>
            <p>Your account has been created by an administrator.</p>
            <p>Click the link below to verify your email address and set your password:</p>
            <p><a href="${setupUrl}">Set Up Your Password</a></p>
            <p>This link expires in 24 hours.</p>
            <p>If you did not expect this email, please ignore it or contact support.</p>
        `
    });

    return {
        id: customer._id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        status: customer.status
    };
};

module.exports = {
    getCustomerOverview,
    getCustomers,
    updateCustomerStatus,
    createCustomer
};
