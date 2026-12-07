
const User = require('../../07-models/User');
const Notification = require('../../07-models/Notification');

const { issueReferralCoupon } = require('./referralCouponService');
const referralSettings = require('./referralSettings');

const createNotificationOnce = async ({
    userId,
    type,
    title,
    message,
    relatedCoupon
}) => {
    const existing = await Notification.findOne({
        userId,
        type,
        relatedCoupon
    });

    if (existing) {
        return existing;
    }

    return Notification.create({
        userId,
        type,
        title,
        message,
        relatedCoupon
    });
};

const issueReferralRewards = async (userId) => {
    const newUser = await User.findById(userId);

    if (!newUser || !newUser.referredBy) {
        return null;
    }

    if (newUser.referralRewardsIssuedAt) {
        return true;
    }

    const referringUser = await User.findById(newUser.referredBy);

    if (!referringUser) {
        throw new Error('Referring customer not found.');
    }

    // New customer reward
    const newUserSettings = referralSettings.NEW_USER;

    const welcomeCoupon = await issueReferralCoupon({
        userId: newUser._id,
        referralUserId: referringUser._id,
        couponPurpose: 'REFERRAL_NEW_USER',
        ...newUserSettings
    });

    // Referrer reward
    const referrerSettings = referralSettings.REFERRER;

    const referrerCoupon = await issueReferralCoupon({
        userId: referringUser._id,
        referralUserId: newUser._id,
        couponPurpose: 'REFERRAL_REFERRER',
        ...referrerSettings
    });

    // Create notifications only if they do not already exist.
    await createNotificationOnce({
        userId: newUser._id,
        type: 'WELCOME_COUPON',
        title: 'Welcome to ELAN!',
        message: `You received a ${newUserSettings.discountValue}% welcome coupon, up to ₹${newUserSettings.maxDiscountAmount}.`,
        relatedCoupon: welcomeCoupon._id
    });

    await createNotificationOnce({
        userId: referringUser._id,
        type: 'REFERRAL_REWARD',
        title: 'You earned a referral reward!',
        message: `${newUser.firstName} ${newUser.lastName} joined ELAN using your referral code. You earned a ${referrerSettings.discountValue}% coupon, up to ₹${referrerSettings.maxDiscountAmount}.`,
        relatedCoupon: referrerCoupon._id
    });

    // Mark completed only after both coupons and notifications succeed.
    await User.updateOne(
        {
            _id: newUser._id,
            referralRewardsIssuedAt: null
        },
        {
            $set: {
                referralRewardsIssuedAt: new Date()
            }
        }
    );

    return true;
};

module.exports = { issueReferralRewards };
