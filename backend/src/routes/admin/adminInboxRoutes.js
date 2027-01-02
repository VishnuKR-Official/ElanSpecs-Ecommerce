const express = require('express');
const router = express.Router();

const adminAuthMiddleware = require('../../middlewares/adminAuthMiddleware');
const adminInboxController = require('../../controllers/admin/adminInboxController');

// Protected admin inbox directory
router.get(
    '/',
    adminAuthMiddleware,
    adminInboxController.list
);

// Send a new message to any customer by email (creates notification + inbox thread)
router.post(
    '/send',
    adminAuthMiddleware,
    adminInboxController.sendMessageToCustomer
);

// Reply to an existing support thread (creates notification for registered customer)
router.post(
    '/:id/reply',
    adminAuthMiddleware,
    adminInboxController.replyToThread
);

// Mark an inbox message as read by admin
router.post(
    '/:id/read',
    adminAuthMiddleware,
    adminInboxController.markThreadRead
);

// Update inbox message status (e.g. OPEN, PENDING_VERIFICATION, RESOLVED, CLOSED)
router.post(
    '/:id/status',
    adminAuthMiddleware,
    adminInboxController.changeThreadStatus
);

module.exports = router;
