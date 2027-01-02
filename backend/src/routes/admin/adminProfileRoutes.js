const express = require('express');
const router = express.Router();
const adminAuthMiddleware = require('../../middlewares/adminAuthMiddleware');
const adminProfileController = require('../../controllers/admin/adminProfileController');
const {
    upload,
    validateProfileImage
} = require('../../middlewares/profileImageUpload');
const profileImageErrorHandler = require('../../middlewares/profileImageErrorHandler');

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