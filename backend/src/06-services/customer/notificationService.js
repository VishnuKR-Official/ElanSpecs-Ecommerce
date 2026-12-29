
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

const isCouponNotificationActive = (notification, userId, now) => {
    // Non-coupon notifications are always kept
    if (!notification.relatedCoupon) {
        return notification.type !== 'WELCOME_COUPON' &&
            notification.type !== 'REFERRAL_REWARD';
    }

    const coupon = notification.relatedCoupon;
    if (!coupon.isActive) return false;
    if (!coupon.expiresAt || new Date(coupon.expiresAt) <= now) return false;

    const userUsedCount = (coupon.usedBy || []).filter(
        (entry) => String(entry.userId) === String(userId)
    ).length;

    const isUsed =
        userUsedCount >= (coupon.usageLimitPerUser || 1) ||
        (coupon.totalUsageLimit != null &&
            coupon.currentUsedCount >= coupon.totalUsageLimit);

    return !isUsed;
};

const getUserNotifications = async (userId, page = 1, limit = 10) => {
    const now = new Date();
    const skip = (page - 1) * limit;

    const allNotifications = await Notification.find({ userId })
        .populate(
            "relatedCoupon",
            "code discountValue maxDiscountAmount isActive expiresAt usageLimitPerUser totalUsageLimit currentUsedCount usedBy"
        )
        .sort({ createdAt: -1 });

    const visibleNotifications = allNotifications.filter((n) =>
        isCouponNotificationActive(n, userId, now)
    );

    const total = visibleNotifications.length;
    const notifications = visibleNotifications.slice(skip, skip + limit);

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
    const now = new Date();
    const unreadNotifications = await Notification.find({
        userId,
        isRead: false
    }).populate(
        "relatedCoupon",
        "isActive expiresAt usageLimitPerUser totalUsageLimit currentUsedCount usedBy"
    );

    return unreadNotifications.filter((n) =>
        isCouponNotificationActive(n, userId, now)
    ).length;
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
