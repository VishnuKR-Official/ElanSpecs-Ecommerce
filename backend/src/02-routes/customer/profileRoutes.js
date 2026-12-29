
const express = require('express');
const router = express.Router();

const authMiddleware = require('../../03-middlewares/authMiddleware');
const changePasswordValidator = require(
    '../../04-validators/customer/changePasswordValidator'
);

const addressValidator = require(
    '../../04-validators/customer/addressValidator'
);

const profileUpdateValidator = require(
    '../../04-validators/customer/profileUpdateValidator'
);

const {
    requestEmailChangeValidator,
    verifyEmailChangeValidator
} = require('../../04-validators/customer/emailChangeValidator');

const validateRequest = require(
    '../../03-middlewares/validateRequest'
);

const {
    upload,
    validateProfileImage
} = require('../../03-middlewares/profileImageUpload');

const profileImageErrorHandler = require('../../03-middlewares/profileImageErrorHandler');

const {
    getProfile,
    updateProfile,
    requestEmailChange,
    verifyEmailChange,
    changePassword,
    uploadProfileImage,
    deleteProfileImage,
    deleteAccount,
    getAddresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    getCoupons
} = require('../../05-controllers/customer/profileController');

// Get customer profile
router.get('/', authMiddleware, getProfile);

// Update customer profile
router.patch(
    '/',
    authMiddleware,
    profileUpdateValidator,
    validateRequest,
    updateProfile
);

// Request verification code for changing registered email
router.post(
    '/email/request-change',
    authMiddleware,
    requestEmailChangeValidator,
    validateRequest,
    requestEmailChange
);

// Verify new email address and complete email change
router.post(
    '/email/verify-change',
    authMiddleware,
    verifyEmailChangeValidator,
    validateRequest,
    verifyEmailChange
);

// Change or set customer password
router.post(
    '/password',
    authMiddleware,
    changePasswordValidator,
    validateRequest,
    changePassword
);

// Upload or replace customer profile image
router.post(
    '/image',
    authMiddleware,
    upload.single('profileImage'),
    validateProfileImage,
    uploadProfileImage,
    profileImageErrorHandler
);

// Delete customer profile image
router.delete('/image', authMiddleware, deleteProfileImage);
// delete account permenently
router.delete('/account', authMiddleware, deleteAccount);
// Get customer coupons
router.get('/coupons', authMiddleware, getCoupons);

// Get all saved delivery addresses
router.get('/addresses', authMiddleware, getAddresses);

// Add a new delivery address
router.post(
    '/addresses',
    authMiddleware,
    addressValidator,
    validateRequest,
    addAddress
);

// Update a saved delivery address
router.patch(
    '/addresses/:addressId',
    authMiddleware,
    addressValidator,
    validateRequest,
    updateAddress
);

// Delete a saved delivery address
router.delete('/addresses/:addressId', authMiddleware, deleteAddress);

// Set a saved address as the default
router.patch(
    '/addresses/:addressId/default',
    authMiddleware,
    setDefaultAddress
);

module.exports = router;
