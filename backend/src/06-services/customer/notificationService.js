
const Notification = require("../../07-models/Notification");

const createNotification = async ({
  userId,
  type,
  title,
  message,
  relatedCoupon = null,
}) => {
  const notification = await Notification.create({
    userId,
    type,
    title,
    message,
    relatedCoupon,
  });

  return notification;
};

const getUserNotifications = async (userId, page = 1, limit = 10) => {
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
        Notification.find({ userId })
            .populate("relatedCoupon", "code discountValue maxDiscountAmount")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),

        Notification.countDocuments({ userId })
    ]);

    return {
        notifications,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    };
};
const markNotificationAsRead = async (notificationId, userId) => {
    const notification = await Notification.findOneAndUpdate(
        {
            _id: notificationId,
            userId
        },
        {
            isRead: true,
            readAt: new Date()
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!notification) {
        const error = new Error('Notification not found.');
        error.statusCode = 404;
        throw error;
    }

    return notification;
};

const getUnreadNotificationCount = async (userId) => {
    const count = await Notification.countDocuments({
        userId,
        isRead: false
    });

    return count;
};

const markAllNotificationsAsRead = async (userId) => {
    const result = await Notification.updateMany(
        {
            userId,
            isRead: false
        },
        {
            $set: {
                isRead: true,
                readAt: new Date()
            }
        }
    );

    return result.modifiedCount;
};

module.exports = {
  createNotification,
  getUserNotifications,
  markNotificationAsRead,
  getUnreadNotificationCount,
  markAllNotificationsAsRead
};
