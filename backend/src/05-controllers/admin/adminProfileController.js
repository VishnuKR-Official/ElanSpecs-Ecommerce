const {
    getAdminProfile,
    updateAdminProfile,
    uploadAdminProfileImage,
    changeAdminPassword,
    updateAdminProfileSecurity
} = require('../../06-services/admin/adminProfileService');

const getAdminProfilePage = async (req, res, next) => {
    try {
        const admin = await getAdminProfile(req.admin._id);

        return res.render('admin/profile/index', {
            admin
        });
    } catch (error) {
        next(error);
    }
};

const updateAdminProfileDetails = async (req, res, next) => {
    try {
        const admin = await updateAdminProfile(
            req.admin._id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Admin profile updated successfully.',
            admin
        });
    } catch (error) {
        next(error);
    }
};

// Upload Admin Profile Image
const uploadAdminProfileImageController = async (req, res, next) => {
    try {
        const result = await uploadAdminProfileImage(
            req.admin._id,
            req.file.buffer
        );

        return res.status(200).json({
            success: true,
            message: 'Admin profile image updated successfully.',
            profileImage: result.profileImage
        });
    } catch (error) {
        next(error);
    }
};

// Change Admin Password
const changeAdminPasswordController = async (req, res, next) => {
    try {
        const result = await changeAdminPassword(
            req.admin._id,
            req.body
        );

        return res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

// Update Admin Security Question
const updateAdminProfileSecurityController = async (req, res, next) => {
    try {
        const result = await updateAdminProfileSecurity(
            req.admin._id,
            req.body
        );

        return res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};
module.exports = {
    getAdminProfilePage,
    updateAdminProfileDetails,
    uploadAdminProfileImageController,
    changeAdminPasswordController,
    updateAdminProfileSecurityController
};