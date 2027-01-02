
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const User = require('../models/User');
const { getUnreadInboxCount } = require('../services/shared/inboxService');
const { noCache, getCookieClearOptions } = require('./sessionCacheMiddleware');

const adminAuthMiddleware = async (req, res, next) => {
    noCache(req, res, () => {});
    try {
        const adminToken = req.cookies.adminToken;

        // First, check for a valid admin session.
        if (adminToken) {
            try {
                const decoded = jwt.verify(
                    adminToken,
                    process.env.JWT_SECRET
                );

                const admin = await Admin.findById(decoded.adminId);

                if (
                    admin &&
                    admin.status === 'ACTIVE' &&
                    admin.tokenVersion === decoded.tokenVersion
                ) {
                    req.admin = admin;
                    try {
                        res.locals.unreadInboxCount = await getUnreadInboxCount();
                    } catch {
                        res.locals.unreadInboxCount = 0;
                    }
                    return next();
                }

            } catch (error) {
                // An invalid admin token must not grant access.
            }

            res.clearCookie('adminToken', getCookieClearOptions());
        }

        // No valid admin session. Check whether this is a customer.
        const customerToken = req.cookies.customerToken;

        if (customerToken) {
            try {
                const decoded = jwt.verify(
                    customerToken,
                    process.env.JWT_SECRET
                );

                const customer = await User.findById(decoded.userId)
                    .select('_id status tokenVersion');

                if (
                    customer &&
                    customer.status === 'ACTIVE' &&
                    customer.tokenVersion === decoded.tokenVersion
                ) {
                    return res.status(403).render(
                        'admin/auth/access-denied',
                        {
                            statusCode: 403,
                            title: 'Forbidden Access',
                            message: 'You are signed in as a customer. Your customer account does not have permission to access the administration area.',
                            buttonText: 'Return to Homepage',
                            buttonUrl: '/'
                        }
                    );
                }

            } catch (error) {
                // Invalid or expired customer token.
            }

            res.clearCookie('customerToken', getCookieClearOptions());
        }

        // No valid admin or customer session.
        return res.status(401).render(
            'admin/auth/access-denied',
            {
                statusCode: 401,
                title: 'Unauthorized Access',
                message: 'You must sign in with an administrator account to access this page.',
                buttonText: 'Go to Admin Login',
                buttonUrl: '/admin/auth/login'
            }
        );

    } catch (error) {
        next(error);
    }
};

module.exports = adminAuthMiddleware;
