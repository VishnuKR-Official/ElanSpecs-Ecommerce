const crypto = require('crypto');
const User = require('../../07-models/User');
const Coupon = require('../../07-models/Coupon');
const Notification = require('../../07-models/Notification');

const referralSettings = require('./referralSettings');

// =========================================
// ISSUE REFERRAL COUPON
// =========================================

const issueReferralCoupon = async ({
    userId,
    referralUserId,
    couponPurpose,
    discountType = 'FLAT_AMOUNT',
    discountValue,
    maxDiscountAmount,
    minOrderValue = 0,
    validityDays = 30
}) => {
    const existingCoupon = await Coupon.findOne({
        assignedTo: userId,
        referralUserId,
        couponPurpose
    });

    if (existingCoupon) {
        return existingCoupon;
    }

    const prefix = couponPurpose === 'REFERRAL_NEW_USER'
        ? 'NEW'
        : 'REF';

    const code = `ELAN-${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const startsAt = new Date();
    const expiresAt = new Date(startsAt);
    expiresAt.setDate(expiresAt.getDate() + validityDays);

    try {
        return await Coupon.create({
            code,
            description: 'Exclusive ELAN referral reward',
            couponPurpose,
            assignedTo: userId,
            referralUserId,
            discountType,
            discountValue,
            maxDiscountAmount,
            minOrderValue,
            usageLimitPerUser: 1,
            totalUsageLimit: 1,
            startsAt,
            expiresAt,
            isActive: true
        });
    } catch (error) {
        if (error.code === 11000) {
            const duplicateCoupon = await Coupon.findOne({
                assignedTo: userId,
                referralUserId,
                couponPurpose
            });

            if (duplicateCoupon) {
                return duplicateCoupon;
            }
        }

        throw error;
    }
};

// =========================================
// CREATE NOTIFICATION ONCE
// =========================================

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

// =========================================
// ISSUE REFERRAL REWARDS
// =========================================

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

    const formatRewardText = (settings) => {
        if (settings.discountType === 'FLAT_AMOUNT') {
            return `₹${settings.discountValue} off`;
        }
        return `${settings.discountValue}% off (up to ₹${settings.maxDiscountAmount})`;
    };

    // Create notifications only if they do not already exist.
    await createNotificationOnce({
        userId: newUser._id,
        type: 'WELCOME_COUPON',
        title: 'Welcome to ELAN!',
        message: `You received a welcome coupon worth ${formatRewardText(newUserSettings)}.`,
        relatedCoupon: welcomeCoupon._id
    });

    await createNotificationOnce({
        userId: referringUser._id,
        type: 'REFERRAL_REWARD',
        title: 'You earned a referral reward!',
        message: `${newUser.firstName} ${newUser.lastName} joined ELAN using your referral code. You earned a coupon worth ${formatRewardText(referrerSettings)}.`,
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

module.exports = {
    issueReferralCoupon,
    issueReferralRewards
};