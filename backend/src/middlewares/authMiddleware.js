const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { USER_STATUS, ERROR_CODES } = require('../constants');

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                code: ERROR_CODES.AUTH_REQUIRED,
                message: 'Authentication required.'
            });
        }

        const token = authHeader.split(' ')[1];

        let decoded;

        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (error) {
            if (error.name === 'TokenExpiredError') {
                return res.status(401).json({
                    success: false,
                    code: ERROR_CODES.TOKEN_EXPIRED,
                    message: 'Your session has expired. Please log in again.'
                });
            }

            return res.status(401).json({
                success: false,
                code: ERROR_CODES.INVALID_TOKEN,
                message: 'Your session is invalid. Please log in again.'
            });
        }

        const user = await User.findById(decoded.userId)
            .select('_id status tokenVersion');

        if (!user) {
            return res.status(401).json({
                success: false,
                code: ERROR_CODES.ACCOUNT_UNAVAILABLE,
                message: 'Your account is no longer available.'
            });
        }

        if (user.status === USER_STATUS.BLOCKED) {
            return res.status(403).json({
                success: false,
                code: ERROR_CODES.ACCOUNT_BLOCKED,
                message: 'Your account has been blocked by the administrator.'
            });
        }

        if (user.status === USER_STATUS.DEACTIVATED) {
            return res.status(403).json({
                success: false,
                code: ERROR_CODES.ACCOUNT_DEACTIVATED,
                message: 'Your account has been deactivated. Please contact customer support if you need to reactivate it.'
            });
        }

        if (user.status !== USER_STATUS.ACTIVE) {
            return res.status(403).json({
                success: false,
                code: ERROR_CODES.ACCOUNT_NOT_ACTIVE,
                message: 'Your account is not currently active.'
            });
        }

        if (user.tokenVersion !== decoded.tokenVersion) {
            return res.status(401).json({
                success: false,
                code: ERROR_CODES.SESSION_INVALIDATED,
                message: 'Your session is no longer valid. Please log in again.'
            });
        }

        req.user = {
            id: user._id
        };

        next();

    } catch (error) {
        next(error);
    }
};

module.exports = authMiddleware;
