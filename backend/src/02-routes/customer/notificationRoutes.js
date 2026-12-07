const express = require('express');
const router = express.Router();

const authMiddleware = require('../../03-middlewares/authMiddleware');

const {
    getNotifications,
    markAsRead,
    getUnreadCount,
    markAllAsRead
} = require('../../05-controllers/customer/notificationController');

// Get customer notifications
router.get('/', authMiddleware, getNotifications);

// Get unread notification count
router.get('/unread-count', authMiddleware, getUnreadCount);

// Mark all notifications as read
router.patch('/mark-all-read', authMiddleware, markAllAsRead);

// Mark a single notification as read
router.patch('/:notificationId/read', authMiddleware, markAsRead);

module.exports = router;