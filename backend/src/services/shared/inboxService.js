const InboxThread = require('../../models/InboxThread');
const User = require('../../models/User');
const { createNotification } = require('../customer/notificationService');
const {
    INBOX_REASONS,
    INBOX_REASON_LABELS,
    INBOX_REASON_VALUES,
    INBOX_STATUS,
    INBOX_STATUS_VALUES,
    INBOX_PRIORITIES,
    INBOX_SENDER_TYPES,
    PAGINATION
} = require('../../constants');

const createSupportThread = async ({
    fullName,
    email,
    reason,
    priority,
    message
}) => {
    const normalizedEmail = email.trim().toLowerCase();
    const matchedUser = await User.findOne({ email: normalizedEmail })
        .select('_id firstName lastName phone');

    const resolvedName = fullName?.trim()
        || (matchedUser ? `${matchedUser.firstName} ${matchedUser.lastName}`.trim() : '')
        || normalizedEmail.split('@')[0];

    const validPriorities = Object.values(INBOX_PRIORITIES);
    const resolvedPriority = priority && validPriorities.includes(priority)
        ? priority
        : INBOX_PRIORITIES.NORMAL;

    const subject = INBOX_REASON_LABELS[reason] || 'Customer Support Inquiry';

    const thread = await InboxThread.create({
        userId: matchedUser ? matchedUser._id : null,
        contactDetails: {
            fullName: resolvedName,
            email: normalizedEmail,
            phone: matchedUser?.phone || null
        },
        reason,
        subject,
        priority: resolvedPriority,
        status: INBOX_STATUS.OPEN,
        isResolved: false,
        isReadByAdmin: false,
        messages: [
            {
                senderType: INBOX_SENDER_TYPES.USER,
                senderUser: matchedUser ? matchedUser._id : null,
                body: message.trim()
            }
        ]
    });

    return {
        id: thread._id,
        status: thread.status,
        reason: thread.reason,
        priority: thread.priority
    };
};

const getUnreadInboxCount = async () => {
    return await InboxThread.countDocuments({
        isReadByAdmin: { $ne: true }
    });
};

const markThreadAsReadByAdmin = async (threadId) => {
    const thread = await InboxThread.findByIdAndUpdate(
        threadId,
        { $set: { isReadByAdmin: true } },
        { new: true }
    );

    if (!thread) {
        const error = new Error('Support message not found.');
        error.statusCode = 404;
        throw error;
    }

    return thread;
};

const getInboxOverview = async () => {
    const [total, unread, open, pending, resolved, closed] = await Promise.all([
        InboxThread.countDocuments(),
        getUnreadInboxCount(),
        InboxThread.countDocuments({ status: INBOX_STATUS.OPEN }),
        InboxThread.countDocuments({ status: INBOX_STATUS.PENDING_VERIFICATION }),
        InboxThread.countDocuments({ status: INBOX_STATUS.RESOLVED }),
        InboxThread.countDocuments({ status: INBOX_STATUS.CLOSED })
    ]);

    return {
        total,
        unread,
        open,
        pending,
        resolved,
        closed
    };
};

const getInboxThreads = async ({
    search = '',
    status = '',
    reason = '',
    page = PAGINATION.DEFAULT_PAGE,
    limit = PAGINATION.DEFAULT_LIMIT
} = {}) => {
    const filter = {};

    if (status && INBOX_STATUS_VALUES.includes(status)) {
        filter.status = status;
    }

    if (reason && INBOX_REASON_VALUES.includes(reason)) {
        filter.reason = reason;
    }

    if (search.trim()) {
        const searchRegex = new RegExp(
            search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
            'i'
        );

        filter.$or = [
            { 'contactDetails.fullName': searchRegex },
            { 'contactDetails.email': searchRegex },
            { subject: searchRegex },
            { 'messages.body': searchRegex }
        ];
    }

    const currentPage = Math.max(PAGINATION.DEFAULT_PAGE, Number(page) || PAGINATION.DEFAULT_PAGE);
    const pageSize = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, Number(limit) || PAGINATION.DEFAULT_LIMIT));

    const [threads, totalThreads] = await Promise.all([
        InboxThread.find(filter)
            .populate('userId', 'firstName lastName status email')
            .sort({ updatedAt: -1 })
            .skip((currentPage - 1) * pageSize)
            .limit(pageSize)
            .lean(),
        InboxThread.countDocuments(filter)
    ]);

    return {
        threads,
        totalThreads,
        currentPage,
        totalPages: Math.ceil(totalThreads / pageSize),
        pageSize
    };
};

const updateInboxThreadStatus = async (threadId, newStatus, adminId) => {
    if (!INBOX_STATUS_VALUES.includes(newStatus)) {
        const error = new Error('Invalid inbox status.');
        error.statusCode = 400;
        throw error;
    }

    const thread = await InboxThread.findById(threadId);

    if (!thread) {
        const error = new Error('Support message not found.');
        error.statusCode = 404;
        throw error;
    }

    thread.status = newStatus;
    thread.isReadByAdmin = true;

    if (newStatus === INBOX_STATUS.RESOLVED) {
        thread.isResolved = true;
        thread.resolvedByAdminId = adminId || null;
    } else if (newStatus === INBOX_STATUS.OPEN || newStatus === INBOX_STATUS.PENDING_VERIFICATION) {
        thread.isResolved = false;
        thread.resolvedByAdminId = null;
    }

    await thread.save();

    return thread;
};

const replyToInboxThread = async (threadId, message, adminId) => {
    const trimmedMessage = typeof message === 'string' ? message.trim() : '';

    if (!trimmedMessage || trimmedMessage.length < 2) {
        const error = new Error('Please enter a reply message.');
        error.statusCode = 400;
        throw error;
    }

    if (trimmedMessage.length > 2000) {
        const error = new Error('Reply message must be 2000 characters or fewer.');
        error.statusCode = 400;
        throw error;
    }

    const thread = await InboxThread.findById(threadId);

    if (!thread) {
        const error = new Error('Support message not found.');
        error.statusCode = 404;
        throw error;
    }

    thread.messages.push({
        senderType: INBOX_SENDER_TYPES.STAFF,
        senderStaff: adminId || null,
        body: trimmedMessage
    });

    if (!thread.assignedAdminId && adminId) {
        thread.assignedAdminId = adminId;
    }

    thread.isReadByAdmin = true;

    let recipientUserId = thread.userId;

    if (!recipientUserId && thread.contactDetails?.email) {
        const matchedUser = await User.findOne({
            email: thread.contactDetails.email.toLowerCase().trim()
        }).select('_id');

        if (matchedUser) {
            recipientUserId = matchedUser._id;
            thread.userId = matchedUser._id;
        }
    }

    await thread.save();

    let notificationSent = false;

    if (recipientUserId) {
        await createNotification({
            userId: recipientUserId,
            type: 'GENERAL',
            title: `Support Reply: ${thread.subject}`,
            message: trimmedMessage
        });
        notificationSent = true;
    }

    return {
        thread,
        notificationSent
    };
};

const sendDirectMessageToCustomer = async ({
    email,
    subject,
    message,
    priority,
    adminId
}) => {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedSubject = typeof subject === 'string' ? subject.trim() : '';
    const trimmedMessage = typeof message === 'string' ? message.trim() : '';

    if (!normalizedEmail) {
        const error = new Error('Please enter the customer email address.');
        error.statusCode = 400;
        throw error;
    }

    if (!trimmedSubject || trimmedSubject.length > 120) {
        const error = new Error('Please enter a subject (max 120 characters).');
        error.statusCode = 400;
        throw error;
    }

    if (!trimmedMessage || trimmedMessage.length < 2 || trimmedMessage.length > 2000) {
        const error = new Error('Message must be between 2 and 2000 characters.');
        error.statusCode = 400;
        throw error;
    }

    const customer = await User.findOne({ email: normalizedEmail })
        .select('_id firstName lastName email phone');

    if (!customer) {
        const error = new Error('No customer account found with that email address.');
        error.statusCode = 404;
        throw error;
    }

    const validPriorities = Object.values(INBOX_PRIORITIES);
    const resolvedPriority = priority && validPriorities.includes(priority)
        ? priority
        : INBOX_PRIORITIES.NORMAL;

    const fullName = `${customer.firstName} ${customer.lastName}`.trim() || customer.email;

    const thread = await InboxThread.create({
        userId: customer._id,
        contactDetails: {
            fullName,
            email: customer.email,
            phone: customer.phone || null
        },
        reason: INBOX_REASONS.GENERAL_INQUIRY,
        subject: trimmedSubject,
        priority: resolvedPriority,
        status: INBOX_STATUS.OPEN,
        isResolved: false,
        isReadByAdmin: true,
        assignedAdminId: adminId || null,
        messages: [
            {
                senderType: INBOX_SENDER_TYPES.STAFF,
                senderStaff: adminId || null,
                body: trimmedMessage
            }
        ]
    });

    await createNotification({
        userId: customer._id,
        type: 'GENERAL',
        title: trimmedSubject,
        message: trimmedMessage
    });

    return {
        thread,
        notificationSent: true
    };
};

const getSupportThreadsByEmail = async (email) => {
    const normalizedEmail = typeof email === 'string'
        ? email.trim().toLowerCase()
        : '';

    if (!normalizedEmail) {
        const error = new Error('Please enter your email address.');
        error.statusCode = 400;
        throw error;
    }

    const threads = await InboxThread.find({
        'contactDetails.email': normalizedEmail
    })
        .select('subject reason priority status createdAt updatedAt messages')
        .sort({ updatedAt: -1 })
        .limit(20)
        .lean();

    return threads.map((thread) => ({
        id: thread._id,
        subject: thread.subject,
        reason: thread.reason,
        reasonLabel: INBOX_REASON_LABELS[thread.reason] || thread.subject,
        priority: thread.priority,
        status: thread.status,
        createdAt: thread.createdAt,
        updatedAt: thread.updatedAt,
        messages: (thread.messages || []).map((msg) => ({
            senderType: msg.senderType,
            body: msg.body,
            createdAt: msg.createdAt
        }))
    }));
};

module.exports = {
    createSupportThread,
    getUnreadInboxCount,
    markThreadAsReadByAdmin,
    getInboxOverview,
    getInboxThreads,
    updateInboxThreadStatus,
    replyToInboxThread,
    sendDirectMessageToCustomer,
    getSupportThreadsByEmail
};
