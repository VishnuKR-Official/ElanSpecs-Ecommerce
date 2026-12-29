const jwt = require('jsonwebtoken');
const User = require('../07-models/User');
const Admin = require('../07-models/Admin');

const getCookieClearOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
});

/**
 * Prevent browsers and proxies from caching auth/session-dependent pages.
 * Stops Back/Forward cache from showing stale login or protected pages.
 */
const noCache = (req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    next();
};

const getValidCustomerFromCookie = async (req, res) => {
    const token = req.cookies?.customerToken;
    if (!token) return null;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select(
            '_id status tokenVersion'
        );

        if (
            user &&
            user.status === 'ACTIVE' &&
            user.tokenVersion === decoded.tokenVersion
        ) {
            return user;
        }
    } catch (error) {
        // Invalid or expired token
    }

    res.clearCookie('customerToken', getCookieClearOptions());
    return null;
};

const getValidAdminFromCookie = async (req, res) => {
    const token = req.cookies?.adminToken;
    if (!token) return null;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const admin = await Admin.findById(decoded.adminId).select(
            '_id status tokenVersion'
        );

        if (
            admin &&
            admin.status === 'ACTIVE' &&
            admin.tokenVersion === decoded.tokenVersion
        ) {
            return admin;
        }
    } catch (error) {
        // Invalid or expired token
    }

    res.clearCookie('adminToken', getCookieClearOptions());
    return null;
};

/**
 * Redirect already-authenticated customers away from login/signup/auth pages.
 */
const redirectIfCustomerAuthenticated = async (req, res, next) => {
    try {
        noCache(req, res, () => {});
        const user = await getValidCustomerFromCookie(req, res);

        if (user) {
            return res.redirect('/');
        }

        return next();
    } catch (error) {
        return next(error);
    }
};

/**
 * Require a valid customer session cookie on protected customer HTML pages.
 */
const requireCustomerPageAuth = async (req, res, next) => {
    try {
        noCache(req, res, () => {});
        const user = await getValidCustomerFromCookie(req, res);

        if (!user) {
            return res.redirect('/login');
        }

        req.customer = user;
        return next();
    } catch (error) {
        return next(error);
    }
};

/**
 * Redirect already-authenticated admins away from admin login/recovery pages.
 */
const redirectIfAdminAuthenticated = async (req, res, next) => {
    try {
        noCache(req, res, () => {});
        const admin = await getValidAdminFromCookie(req, res);

        if (admin) {
            return res.redirect('/admin/dashboard');
        }

        return next();
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    noCache,
    getCookieClearOptions,
    redirectIfCustomerAuthenticated,
    requireCustomerPageAuth,
    redirectIfAdminAuthenticated
};
