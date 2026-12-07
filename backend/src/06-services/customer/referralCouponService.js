
const crypto = require('crypto');
const Coupon = require('../../07-models/Coupon');

const issueReferralCoupon = async ({
    userId,
    referralUserId,
    couponPurpose,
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
            discountType: 'PERCENTAGE',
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

module.exports = { issueReferralCoupon };
