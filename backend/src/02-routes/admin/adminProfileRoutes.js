const express = require('express');
const router = express.Router();
const adminAuthMiddleware = require('../../03-middlewares/adminAuthMiddleware');
const adminProfileController = require('../../05-controllers/admin/adminProfileController');
const {
    upload,
    validateProfileImage
} = require('../../03-middlewares/profileImageUpload');
const profileImageErrorHandler = require('../../03-middlewares/profileImageErrorHandler');

// Protected Admin Profile page
router.get(
    '/',
    adminAuthMiddleware,
    adminProfileController.getAdminProfilePage
);

// Update Admin Personal Details
router.post(
    '/update',
    adminAuthMiddleware,
    adminProfileController.updateAdminProfileDetails
);
// Upload or replace Admin Profile Image
router.post(
    '/image',
    adminAuthMiddleware,
    upload.single('profileImage'),
    validateProfileImage,
    adminProfileController.uploadAdminProfileImageController,
    profileImageErrorHandler
);

// Change Admin Password
router.post(
    '/password',
    adminAuthMiddleware,
    adminProfileController.changeAdminPasswordController
);

// Update Admin Security Question and Answer
router.post(
    '/security',
    adminAuthMiddleware,
    adminProfileController.updateAdminProfileSecurityController
);

module.exports = router;