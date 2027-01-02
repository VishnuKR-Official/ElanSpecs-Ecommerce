const {
    getInboxOverview,
    getInboxThreads,
    updateInboxThreadStatus,
    markThreadAsReadByAdmin,
    replyToInboxThread,
    sendDirectMessageToCustomer
} = require('../../services/shared/inboxService');
const {
    INBOX_REASON_LABELS,
    INBOX_STATUS_VALUES,
    PAGINATION,
    REGEX
} = require('../../constants');

const listInbox = async (req, res, next) => {
    try {
        const search = typeof req.query.search === 'string'
            ? req.query.search
            : '';

        const status = typeof req.query.status === 'string'
            ? req.query.status
            : '';

        const reason = typeof req.query.reason === 'string'
            ? req.query.reason
            : '';

        const page = req.query.page || PAGINATION.DEFAULT_PAGE;

        const [overview, inboxData] = await Promise.all([
            getInboxOverview(),
            getInboxThreads({
                search,
                status,
                reason,
                page,
                limit: PAGINATION.DEFAULT_LIMIT
            })
        ]);

        return res.render('admin/inbox/index', {
            admin: req.admin,
            overview,
            threads: inboxData.threads,
            pagination: inboxData,
            filters: { search, status, reason },
            reasonLabels: INBOX_REASON_LABELS
        });
    } catch (error) {
        next(error);
    }
};

const changeThreadStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!REGEX.OBJECT_ID.test(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid message ID.'
            });
        }

        if (!INBOX_STATUS_VALUES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid inbox status.'
            });
        }

        await updateInboxThreadStatus(id, status, req.admin?._id);

        return res.json({
            success: true,
            message: 'Support message status updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

const replyToThread = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { message } = req.body;

        if (!REGEX.OBJECT_ID.test(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid message ID.'
            });
        }

        const result = await replyToInboxThread(id, message, req.admin?._id);

        return res.status(201).json({
            success: true,
            message: result.notificationSent
                ? 'Reply sent and customer notified.'
                : 'Reply saved to thread (no registered customer account linked).',
            data: {
                notificationSent: result.notificationSent
            }
        });
    } catch (error) {
        next(error);
    }
};

const sendMessageToCustomer = async (req, res) => {
    try {
        const { email, subject, message, priority } = req.body;

        await sendDirectMessageToCustomer({
            email,
            subject,
            message,
            priority,
            adminId: req.admin?._id
        });

        return res.status(201).json({
            success: true,
            message: 'Message sent to customer as a notification.'
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to send message to customer.'
        });
    }
};

const markThreadRead = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!REGEX.OBJECT_ID.test(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid message ID.'
            });
        }

        await markThreadAsReadByAdmin(id);

        return res.json({
            success: true,
            message: 'Message marked as read.'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    list: listInbox,
    changeThreadStatus,
    markThreadRead,
    replyToThread,
    sendMessageToCustomer
};
