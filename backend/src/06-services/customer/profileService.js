const crypto = require('crypto');
const { sendEmail } = require('../shared/emailService');
const User = require('../../07-models/User');
const DeletedCustomer = require('../../07-models/DeletedCustomer');
const {
    hashCustomerEmail
} = require('../../09-utils/deletedCustomerUtils');
const Notification = require('../../07-models/Notification');
const Coupon = require('../../07-models/Coupon');
const {
    hashPassword,
    comparePassword
} = require('../../09-utils/password');
const cloudinary = require('../../01-config/cloudinary');
const { Readable } = require('stream');

// Upload an image buffer to Cloudinary
const uploadToCloudinary = (buffer) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: 'elan/customer-profile-images',
                resource_type: 'image',
                transformation: [
                    {
                        width: 600,
                        height: 600,
                        crop: 'fill',
                        gravity: 'auto'
                    },
                    {
                        quality: 'auto',
                        fetch_format: 'auto'
                    }
                ]
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        Readable.from([buffer]).pipe(uploadStream);
    });
};

// Get the authenticated customer's profile

const getCustomerProfile = async (userId) => {
    const user = await User.findById(userId).select(
        '_id firstName lastName email phone profileImage patronTier defaultFrameFit defaultCaliber addresses referralCode googleId passwordHash createdAt'
    );

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const profile = user.toObject();

    // Determine whether the customer has a password.
    const hasPassword = Boolean(profile.passwordHash);

    // Never expose the password hash to the frontend.
    delete profile.passwordHash;

    return {
        ...profile,
        googleLinked: Boolean(user.googleId),
        hasPassword
    };
};

// Update the customer's personal details and eyewear preferences
const updateCustomerProfile = async (userId, profileData) => {
    const allowedFields = [
        'firstName',
        'lastName',
        'phone',
        'defaultFrameFit',
        'defaultCaliber'
    ];

    const updates = {};

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(profileData, field)) {
            if (typeof profileData[field] !== 'string') {
                const error = new Error(`Invalid value for ${field}.`);
                error.statusCode = 400;
                throw error;
            }

            updates[field] = profileData[field].trim();
        }
    }

    if (Object.keys(updates).length === 0) {
        const error = new Error('No profile details were provided.');
        error.statusCode = 400;
        throw error;
    }

    if (updates.phone) {
        const existingPhoneUser = await User.findOne({
            _id: { $ne: userId },
            phone: updates.phone
        }).select('_id');

        if (existingPhoneUser) {
            const message =
                'This mobile number is already registered to another account.';
            const error = new Error(message);
            error.statusCode = 409;
            error.errors = [{ field: 'phone', message }];
            throw error;
        }
    }

    let user;
    try {
        user = await User.findByIdAndUpdate(
            userId,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        ).select(
            '_id firstName lastName email phone profileImage patronTier defaultFrameFit defaultCaliber addresses referralCode googleId passwordHash createdAt'
        );
    } catch (err) {
        if (err.code === 11000) {
            const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0];

            let message =
                'One of the values you entered is already in use by another account.';
            let errors;

            if (duplicateField === 'phone') {
                message =
                    'This mobile number is already registered to another account.';
                errors = [{ field: 'phone', message }];
            } else if (duplicateField === 'email') {
                message =
                    'This email address is already registered to another account.';
                errors = [{ field: 'email', message }];
            }

            const error = new Error(message);
            error.statusCode = 409;
            if (errors) error.errors = errors;
            throw error;
        }

        if (err.name === 'ValidationError' && err.errors) {
            const fieldErrors = Object.entries(err.errors).map(
                ([field, detail]) => ({
                    field,
                    message: detail.message || `Invalid value for ${field}.`
                })
            );

            const error = new Error(
                fieldErrors[0]?.message || 'Please check the entered profile details.'
            );
            error.statusCode = 400;
            error.errors = fieldErrors;
            throw error;
        }

        throw err;
    }

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const profile = user.toObject();
    const hasPassword = Boolean(profile.passwordHash);
    delete profile.passwordHash;

    return {
        ...profile,
        googleLinked: Boolean(user.googleId),
        hasPassword
    };
};

// Upload or replace the customer's profile image
const uploadCustomerProfileImage = async (userId, imageBuffer) => {
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const oldPublicId = user.profileImagePublicId;

    // Upload the new image first
    const uploadedImage = await uploadToCloudinary(imageBuffer);

    try {
        user.profileImage = uploadedImage.secure_url;
        user.profileImagePublicId = uploadedImage.public_id;

        await user.save();
    } catch (error) {
        // Clean up the new Cloudinary image if saving fails
        await cloudinary.uploader.destroy(uploadedImage.public_id)
            .catch((cleanupError) => {
                console.error('CLOUDINARY CLEANUP ERROR:', cleanupError.message);
            });

        throw error;
    }

    // Delete the previous Cloudinary image after the new one is saved
    // Google profile images have no Cloudinary public ID, so they are preserved.
    if (oldPublicId) {
        try {
            await cloudinary.uploader.destroy(oldPublicId);
        } catch (error) {
            console.error('OLD PROFILE IMAGE CLEANUP ERROR:', error.message);
        }
    }

    return {
        profileImage: user.profileImage
    };
};

// Delete the customer's profile image
const deleteCustomerProfileImage = async (userId) => {
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const oldPublicId = user.profileImagePublicId;

    // Clear the database reference first
    user.profileImage = null;
    user.profileImagePublicId = null;

    await user.save();

    // Delete only images stored in our Cloudinary account
    if (oldPublicId) {
        try {
            await cloudinary.uploader.destroy(oldPublicId);
        } catch (error) {
            console.error('PROFILE IMAGE DELETE ERROR:', error.message);
        }
    }

    return {
        profileImage: null
    };
};



// Change an existing password or set the first password
const changeCustomerPassword = async (
    userId,
    { currentPassword, newPassword }
) => {
    const user = await User.findById(userId).select(
        '_id passwordHash status'
    );

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    if (user.status !== 'ACTIVE') {
        const error = new Error('Your account is not active.');
        error.statusCode = 403;
        throw error;
    }

    // Existing password accounts must verify their current password.
    if (user.passwordHash) {
        if (
            typeof currentPassword !== 'string' ||
            !currentPassword
        ) {
            const error = new Error(
                'Please enter your current password.'
            );
            error.statusCode = 400;
            throw error;
        }

        const isPasswordValid = await comparePassword(
            currentPassword,
            user.passwordHash
        );

        if (!isPasswordValid) {
            const error = new Error('Current password is incorrect.');
            error.statusCode = 401;
            throw error;
        }
    }

    // Google-only accounts can set their first password.
    user.passwordHash = await hashPassword(newPassword);

    await user.save();

    return {
        hasPassword: true
    };
};

// =========================================
// CUSTOMER DELIVERY ADDRESS MANAGEMENT
// =========================================

// Convert frontend address fields into the User model format
const prepareAddressData = (addressData) => {
    const fieldMap = {
        recipientName: 'fullName',
        phone: 'phone',
        addressLine1: 'addressLine1',
        addressLine2: 'addressLine2',
        landmark: 'landmark',
        city: 'city',
        state: 'state',
        postalCode: 'postalCode',
        country: 'country'
    };

    const updates = {};

    for (const [frontendField, modelField] of Object.entries(fieldMap)) {
        if (Object.prototype.hasOwnProperty.call(addressData, frontendField)) {
            const value = addressData[frontendField];

            if (typeof value !== 'string') {
                const error = new Error(`Invalid value for ${frontendField}.`);
                error.statusCode = 400;
                throw error;
            }

            updates[modelField] = value.trim();
        }
    }

    if (Object.prototype.hasOwnProperty.call(addressData, 'addressType')) {
        const typeMap = {
            home: 'HOME',
            office: 'WORK',
            secondary: 'OTHER'
        };

        const mappedType = typeMap[addressData.addressType];

        if (!mappedType) {
            const error = new Error('Invalid address type.');
            error.statusCode = 400;
            throw error;
        }

        updates.addressType = mappedType;
    }

    if (Object.prototype.hasOwnProperty.call(addressData, 'isDefault')) {
        if (typeof addressData.isDefault !== 'boolean') {
            const error = new Error('Invalid default address selection.');
            error.statusCode = 400;
            throw error;
        }

        updates.isDefault = addressData.isDefault;
    }

    return updates;
};

// Format addresses for the frontend
const formatCustomerAddresses = (addresses) => {
    return addresses.map((address) => ({
        _id: address._id,
        recipientName: address.fullName,
        phone: address.phone,
        addressLine1: address.addressLine1,
        addressLine2: address.addressLine2 || '',
        landmark: address.landmark || '',
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
        country: address.country,
        addressType: {
            HOME: 'home',
            WORK: 'office',
            OTHER: 'secondary'
        }[address.addressType],
        isDefault: address.isDefault
    }));
};

// Get all saved delivery addresses
const getCustomerAddresses = async (userId) => {
    const user = await User.findById(userId).select('addresses');

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    return formatCustomerAddresses(user.addresses);
};

// Add a new delivery address
const addCustomerAddress = async (userId, addressData) => {
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const newAddress = prepareAddressData(addressData);

    const requiredFields = [
        'fullName',
        'phone',
        'addressLine1',
        'city',
        'state',
        'postalCode'
    ];

    for (const field of requiredFields) {
        if (!newAddress[field]) {
            const error = new Error(`${field} is required.`);
            error.statusCode = 400;
            throw error;
        }
    }

    // The first address automatically becomes the default.
    const shouldBeDefault =
        newAddress.isDefault === true || user.addresses.length === 0;

    if (shouldBeDefault) {
        user.addresses.forEach((address) => {
            address.isDefault = false;
        });
    }

    newAddress.isDefault = shouldBeDefault;

    user.addresses.push(newAddress);

    await user.save();

    return formatCustomerAddresses(user.addresses);
};

// Update an existing delivery address
const updateCustomerAddress = async (userId, addressId, addressData) => {
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const address = user.addresses.id(addressId);

    if (!address) {
        const error = new Error('Delivery address not found.');
        error.statusCode = 404;
        throw error;
    }

    const updates = prepareAddressData(addressData);

    const requiredFields = [
        'fullName',
        'phone',
        'addressLine1',
        'city',
        'state',
        'postalCode'
    ];

    for (const [field, value] of Object.entries(updates)) {
        if (requiredFields.includes(field) && !value) {
            const error = new Error(`${field} is required.`);
            error.statusCode = 400;
            throw error;
        }
    }

    // If this address is selected as default, unset the others.
    if (updates.isDefault === true) {
        user.addresses.forEach((savedAddress) => {
            savedAddress.isDefault = false;
        });
    }

    // Do not allow an existing default to be accidentally unset.
    if (address.isDefault && updates.isDefault === false) {
        updates.isDefault = true;
    }

    Object.assign(address, updates);

    await user.save();

    return formatCustomerAddresses(user.addresses);
};

// Delete a saved delivery address
const deleteCustomerAddress = async (userId, addressId) => {
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const address = user.addresses.id(addressId);

    if (!address) {
        const error = new Error('Delivery address not found.');
        error.statusCode = 404;
        throw error;
    }

    const wasDefault = address.isDefault;

    user.addresses.pull({ _id: addressId });

    // If the default address was deleted, choose another saved address.
    if (wasDefault && user.addresses.length > 0) {
        user.addresses[0].isDefault = true;
    }

    await user.save();

    return formatCustomerAddresses(user.addresses);
};

// Set an existing address as the default
const setDefaultCustomerAddress = async (userId, addressId) => {
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const address = user.addresses.id(addressId);

    if (!address) {
        const error = new Error('Delivery address not found.');
        error.statusCode = 404;
        throw error;
    }

    user.addresses.forEach((savedAddress) => {
        savedAddress.isDefault = savedAddress._id.equals(address._id);
    });

    await user.save();

    return formatCustomerAddresses(user.addresses);
};

// Permanently delete a customer account
const deleteCustomerAccount = async (
    userId,
    deletionSource = 'CUSTOMER'
) => {
    const user = await User.findById(userId).select(
        '_id email profileImagePublicId'
    );
    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const profileImagePublicId = user.profileImagePublicId;

    // Preserve minimal account deletion history.
    await DeletedCustomer.create({
        userId: user._id,
        emailHash: hashCustomerEmail(user.email),
        deletionSource
    });

    // Remove the deleted customer's personal notifications.
    await Notification.deleteMany({
        userId: user._id
    });

    // Preserve referral relationships and existing rewards.
    // Only remove the reference to the deleted customer.
    await User.updateMany(
        { referredBy: user._id },
        { $set: { referredBy: null } }
    );

    // Deactivate unused referral coupons assigned to this customer.
    // Keep coupon documents and redemption history intact.
    await Coupon.updateMany(
        {
            assignedTo: user._id,
            couponPurpose: {
                $in: ['REFERRAL_NEW_USER', 'REFERRAL_REFERRER']
            },
            currentUsedCount: 0
        },
        { $set: { isActive: false } }
    );

    // Permanently remove the customer account.
    await User.deleteOne({ _id: user._id });

    // Attempt Cloudinary cleanup after account deletion.
    if (profileImagePublicId) {
        try {
            await cloudinary.uploader.destroy(profileImagePublicId);
        } catch (error) {
            console.error(
                'ACCOUNT PROFILE IMAGE CLEANUP ERROR:',
                error.message
            );
        }
    }

    return {
        deleted: true
    };
};


// =========================================
// CUSTOMER EMAIL CHANGE
// =========================================

const requestEmailChange = async (userId, newEmail) => {
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    newEmail = newEmail.trim().toLowerCase();

    if (newEmail === user.email.toLowerCase()) {
        const error = new Error('This is already your registered email address.');
        error.statusCode = 400;
        throw error;
    }

    const existingUser = await User.findOne({
        email: newEmail,
        _id: { $ne: userId }
    });

    if (existingUser) {
        const error = new Error('This email address is already registered.');
        error.statusCode = 409;
        throw error;
    }

    const now = new Date();
    const currentOTP = user.emailChangeOtp || {};

    const isSamePendingEmail = currentOTP.newEmail === newEmail;
    const isResend = Boolean(
        isSamePendingEmail && currentOTP.codeHash
    );

    if (currentOTP.lockedUntil && currentOTP.lockedUntil > now) {
        const error = new Error('Too many incorrect attempts. Try again later.');
        error.statusCode = 429;
        throw error;
    }

    if (isResend) {
        if (
            currentOTP.resendAvailableAt &&
            currentOTP.resendAvailableAt > now
        ) {
            const error = new Error('Please wait before requesting another OTP.');
            error.statusCode = 429;
            throw error;
        }

        if (currentOTP.resendCount >= 5) {
            const error = new Error('Maximum OTP resend attempts reached.');
            error.statusCode = 429;
            throw error;
        }
    }

    const otp = crypto.randomInt(100000, 1000000).toString();

    const codeHash = crypto
        .createHash('sha256')
        .update(otp)
        .digest('hex');

    user.emailChangeOtp = {
        newEmail,
        codeHash,
        expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
        resendAvailableAt: new Date(now.getTime() + 60 * 1000),
        resendCount: isResend ? currentOTP.resendCount + 1 : 0,
        failedAttempts: 0,
        lockedUntil: null
    };

    await user.save();

    await sendEmail({
        to: newEmail,
        subject: 'ELAN Email Change Verification',
        text: `Your ELAN email change verification code is ${otp}. It expires in 10 minutes.`,
        html: `
            <h2>ELAN Email Verification</h2>
            <p>Use this code to verify your new email address:</p>
            <h1>${otp}</h1>
            <p>This code expires in 10 minutes.</p>
            <p>If you did not request this change, please ignore this email.</p>
        `
    });

    return true;
};

const verifyEmailChange = async (userId, otp) => {
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error('Customer account not found.');
        error.statusCode = 404;
        throw error;
    }

    const currentOTP = user.emailChangeOtp || {};
    const now = new Date();

    if (!currentOTP.newEmail || !currentOTP.codeHash) {
        const error = new Error('Please request an email verification code first.');
        error.statusCode = 400;
        throw error;
    }

    if (currentOTP.lockedUntil && currentOTP.lockedUntil > now) {
        const error = new Error('Too many incorrect attempts. Try again later.');
        error.statusCode = 429;
        throw error;
    }

    if (!currentOTP.expiresAt || currentOTP.expiresAt < now) {
        const error = new Error('Verification code has expired. Please request a new one.');
        error.statusCode = 400;
        throw error;
    }

    const submittedHash = crypto
        .createHash('sha256')
        .update(otp)
        .digest('hex');

    const expectedHash = Buffer.from(currentOTP.codeHash, 'hex');
    const actualHash = Buffer.from(submittedHash, 'hex');

    const isValid = expectedHash.length === actualHash.length &&
        crypto.timingSafeEqual(expectedHash, actualHash);

    if (!isValid) {
        currentOTP.failedAttempts += 1;

        if (currentOTP.failedAttempts >= 5) {
            currentOTP.lockedUntil = new Date(now.getTime() + 15 * 60 * 1000);
        }

        await user.save();

        const error = new Error(
            currentOTP.failedAttempts >= 5
                ? 'Too many incorrect attempts. Try again later.'
                : 'Incorrect verification code.'
        );

        error.statusCode = currentOTP.failedAttempts >= 5 ? 429 : 400;
        throw error;
    }

    const existingUser = await User.findOne({
        email: currentOTP.newEmail,
        _id: { $ne: userId }
    });

    if (existingUser) {
        const error = new Error('This email address is already registered.');
        error.statusCode = 409;
        throw error;
    }

    user.email = currentOTP.newEmail;
    user.emailChangeOtp = {};

    await user.save();

    return {
        email: user.email
    };
};

// Get coupons assigned to the authenticated customer
const getCustomerCoupons = async (userId) => {
    const now = new Date();

    const coupons = await Coupon.find({
        assignedTo: userId,
        isActive: true,
        expiresAt: { $gt: now }
    })
        .sort({ createdAt: -1 })
        .select(
            'code description couponPurpose discountType discountValue maxDiscountAmount minOrderValue usageLimitPerUser totalUsageLimit currentUsedCount usedBy startsAt expiresAt isActive createdAt'
        )
        .lean();

    const activeCoupons = [];

    for (const coupon of coupons) {
        const userUsedCount = (coupon.usedBy || []).filter(
            (entry) => String(entry.userId) === String(userId)
        ).length;

        const isUsed =
            userUsedCount >= (coupon.usageLimitPerUser || 1) ||
            (coupon.totalUsageLimit != null &&
                coupon.currentUsedCount >= coupon.totalUsageLimit);

        if (isUsed) {
            continue;
        }

        const msRemaining = new Date(coupon.expiresAt).getTime() - now.getTime();
        const daysRemaining = Math.max(
            0,
            Math.ceil(msRemaining / (1000 * 60 * 60 * 24))
        );

        activeCoupons.push({
            _id: coupon._id,
            code: coupon.code,
            description: coupon.description || 'Exclusive ELAN reward coupon',
            couponPurpose: coupon.couponPurpose,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            maxDiscountAmount: coupon.maxDiscountAmount ?? null,
            minOrderValue: coupon.minOrderValue || 0,
            startsAt: coupon.startsAt,
            expiresAt: coupon.expiresAt,
            daysRemaining,
            status: 'ACTIVE'
        });
    }

    return activeCoupons;
};

module.exports = {
    getCustomerProfile,
    updateCustomerProfile,
    changeCustomerPassword,
    uploadCustomerProfileImage,
    deleteCustomerProfileImage,
    deleteCustomerAccount,
    getCustomerAddresses,
    addCustomerAddress,
    updateCustomerAddress,
    deleteCustomerAddress,
    setDefaultCustomerAddress,
    getCustomerCoupons,
    requestEmailChange,
    verifyEmailChange
};