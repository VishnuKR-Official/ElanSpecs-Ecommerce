
const jwt = require('jsonwebtoken');
const User = require('../07-models/User');
const DeletedCustomer = require('../07-models/DeletedCustomer');

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                code: 'AUTH_REQUIRED',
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
                    code: 'TOKEN_EXPIRED',
                    message: 'Your session has expired. Please log in again.'
                });
            }

            return res.status(401).json({
                success: false,
                code: 'INVALID_TOKEN',
                message: 'Your session is invalid. Please log in again.'
            });
        }

        const user = await User.findById(decoded.userId)
            .select('_id status tokenVersion');

        if (!user) {
            const deletedAccount = await DeletedCustomer.findOne({
                userId: decoded.userId,
                deletionSource: 'ADMIN'
            });

            if (deletedAccount) {
                return res.status(403).json({
                    success: false,
                    code: 'ACCOUNT_DELETED',
                    message: 'Your account was deleted by the administrator.'
                });
            }

            return res.status(401).json({
                success: false,
                code: 'ACCOUNT_UNAVAILABLE',
                message: 'Your account is no longer available.'
            });
        }

        if (user.status === 'BLOCKED') {
            return res.status(403).json({
                success: false,
                code: 'ACCOUNT_BLOCKED',
                message: 'Your account has been blocked by the administrator.'
            });
        }

        if (user.status !== 'ACTIVE') {
            return res.status(403).json({
                success: false,
                code: 'ACCOUNT_NOT_ACTIVE',
                message: 'Your account is not currently active.'
            });
        }

        if (user.tokenVersion !== decoded.tokenVersion) {
            return res.status(401).json({
                success: false,
                code: 'SESSION_INVALIDATED',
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
