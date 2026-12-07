const mongoose = require('mongoose');
const {
    getUserNotifications,
    markNotificationAsRead,
      getUnreadNotificationCount,
          markAllNotificationsAsRead
} = require('../../06-services/customer/notificationService');

const getNotifications = async (req, res) => {
    try {
        const rawPage = req.query.page ?? '1';
        const rawLimit = req.query.limit ?? '10';

        if (!/^\d+$/.test(rawPage) || !/^\d+$/.test(rawLimit)) {
            return res.status(400).json({
                success: false,
                message: 'Page and limit must be valid positive integers.'
            });
        }

        const page = Number(rawPage);
        const limit = Number(rawLimit);

        if (page < 1 || limit < 1) {
            return res.status(400).json({
                success: false,
                message: 'Page and limit must be greater than zero.'
            });
        }

        const safeLimit = Math.min(limit, 50);

        const result = await getUserNotifications(
            req.user.id,
            page,
            safeLimit
        );

        return res.status(200).json({
            success: true,
            ...result
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve notifications.'
        });
    }
};

const markAsRead = async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.notificationId)) {
    return res.status(400).json({
        success: false,
        message: 'Invalid notification ID.'
    });
}
        const notification = await markNotificationAsRead(
            req.params.notificationId,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: 'Notification marked as read.',
            data: notification
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to update notification.'
        });
    }
};

const getUnreadCount = async (req, res) => {
    try {
        const count = await getUnreadNotificationCount(req.user.id);

        return res.status(200).json({
            success: true,
            count
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve unread notification count.'
        });
    }
};


const markAllAsRead = async (req, res) => {
    try {
        const modifiedCount = await markAllNotificationsAsRead(req.user.id);

        return res.status(200).json({
            success: true,
            message: 'All notifications marked as read.',
            modifiedCount
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Unable to mark all notifications as read.'
        });
    }
};
module.exports = {
  getNotifications,
    markAsRead,
    getUnreadCount,
    markAllAsRead
};
