const Admin = require('../../07-models/Admin');
const {
    hashPassword,
    comparePassword
} = require('../../09-utils/password');
const cloudinary = require('../../01-config/cloudinary');
const { Readable } = require('stream');

// Get Admin Profile
const getAdminProfile = async (adminId) => {
    const admin = await Admin.findById(adminId).select(
        '_id name email phone role status profileImage securityQuestion lastLoginAt lastLogoutAt createdAt'
    );

    if (!admin) {
        const error = new Error('Admin account not found.');
        error.statusCode = 404;
        throw error;
    }

    return admin;
};

// Update Admin Personal Details
const updateAdminProfile = async (adminId, profileData) => {
    const updates = {};

    if (Object.prototype.hasOwnProperty.call(profileData, 'name')) {
        if (
            typeof profileData.name !== 'string' ||
            !profileData.name.trim()
        ) {
            const error = new Error('A valid admin name is required.');
            error.statusCode = 400;
            throw error;
        }

        updates.name = profileData.name.trim();
    }

    if (Object.prototype.hasOwnProperty.call(profileData, 'phone')) {
        if (typeof profileData.phone !== 'string') {
            const error = new Error('Invalid phone number.');
            error.statusCode = 400;
            throw error;
        }

        updates.phone = profileData.phone.trim();
    }

    if (Object.keys(updates).length === 0) {
        const error = new Error('No profile details were provided.');
        error.statusCode = 400;
        throw error;
    }

    const admin = await Admin.findByIdAndUpdate(
        adminId,
        { $set: updates },
        {
            new: true,
            runValidators: true
        }
    ).select(
        '_id name email phone role profileImage securityQuestion lastLoginAt lastLogoutAt createdAt'
    );

    if (!admin) {
        const error = new Error('Admin account not found.');
        error.statusCode = 404;
        throw error;
    }

    return admin;
};

// Upload or replace Admin profile image
const uploadAdminProfileImage = async (adminId, imageBuffer) => {
    const admin = await Admin.findById(adminId);

    if (!admin) {
        const error = new Error('Admin account not found.');
        error.statusCode = 404;
        throw error;
    }

    const oldPublicId = admin.profileImagePublicId;

    const uploadedImage = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: 'elan/admin-profile-images',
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
                if (error) return reject(error);
                resolve(result);
            }
        );

        Readable.from([imageBuffer]).pipe(uploadStream);
    });

    try {
        admin.profileImage = uploadedImage.secure_url;
        admin.profileImagePublicId = uploadedImage.public_id;

        await admin.save();
    } catch (error) {
        await cloudinary.uploader.destroy(uploadedImage.public_id)
            .catch(cleanupError => {
                console.error('CLOUDINARY CLEANUP ERROR:', cleanupError.message);
            });

        throw error;
    }

    if (oldPublicId) {
        try {
            await cloudinary.uploader.destroy(oldPublicId);
        } catch (error) {
            console.error('OLD ADMIN IMAGE CLEANUP ERROR:', error.message);
        }
    }

    return {
        profileImage: admin.profileImage
    };
};

// Change Admin Password
const changeAdminPassword = async (
    adminId,
    { currentPassword, newPassword }
) => {
    const admin = await Admin.findById(adminId).select(
        '_id passwordHash status'
    );

    if (!admin) {
        const error = new Error('Admin account not found.');
        error.statusCode = 404;
        throw error;
    }

    if (admin.status !== 'ACTIVE') {
        const error = new Error('Admin account is not active.');
        error.statusCode = 403;
        throw error;
    }

    if (
        typeof currentPassword !== 'string' ||
        !currentPassword
    ) {
        const error = new Error('Please enter your current password.');
        error.statusCode = 400;
        throw error;
    }

    if (
        typeof newPassword !== 'string' ||
        newPassword.length < 8
    ) {
        const error = new Error(
            'New password must contain at least 8 characters.'
        );
        error.statusCode = 400;
        throw error;
    }

    const isPasswordValid = await comparePassword(
        currentPassword,
        admin.passwordHash
    );

    if (!isPasswordValid) {
        const error = new Error('Current password is incorrect.');
        error.statusCode = 401;
        throw error;
    }

    admin.passwordHash = await hashPassword(newPassword);

    await admin.save();

    return {
        success: true,
        message: 'Admin password changed successfully.'
    };
};

// Update Admin Security Question and Answer
const updateAdminProfileSecurity = async (
    adminId,
    { currentPassword, securityQuestion, securityAnswer }
) => {
    const admin = await Admin.findById(adminId).select(
        '_id passwordHash status'
    );

    if (!admin || admin.status !== 'ACTIVE') {
        const error = new Error('Active admin account not found.');
        error.statusCode = 404;
        throw error;
    }

    if (
        typeof currentPassword !== 'string' ||
        !currentPassword
    ) {
        const error = new Error('Please enter your current password.');
        error.statusCode = 400;
        throw error;
    }

    if (
        typeof securityQuestion !== 'string' ||
        !securityQuestion.trim() ||
        typeof securityAnswer !== 'string' ||
        !securityAnswer.trim()
    ) {
        const error = new Error(
            'Security question and answer are required.'
        );
        error.statusCode = 400;
        throw error;
    }

    const isPasswordValid = await comparePassword(
        currentPassword,
        admin.passwordHash
    );

    if (!isPasswordValid) {
        const error = new Error('Current password is incorrect.');
        error.statusCode = 401;
        throw error;
    }

    admin.securityQuestion = securityQuestion.trim();
    admin.securityAnswerHash = await hashPassword(
        securityAnswer.trim().toLowerCase()
    );

    await admin.save();

    return {
        success: true,
        message: 'Admin security question updated successfully.'
    };
};

module.exports = {
    getAdminProfile,
    updateAdminProfile,
    uploadAdminProfileImage,
    changeAdminPassword,
    updateAdminProfileSecurity
};