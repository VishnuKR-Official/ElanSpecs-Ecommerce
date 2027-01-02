
const express = require('express');
const router = express.Router();

const authMiddleware = require('../../middlewares/authMiddleware');
const changePasswordValidator = require(
    '../../validators/customer/changePasswordValidator'
);

const addressValidator = require(
    '../../validators/customer/addressValidator'
);

const profileUpdateValidator = require(
    '../../validators/customer/profileUpdateValidator'
);

const {
    requestEmailChangeValidator,
    verifyEmailChangeValidator
} = require('../../validators/customer/emailChangeValidator');

const validateRequest = require(
    '../../middlewares/validateRequest'
);

const {
    upload,
    validateProfileImage
} = require('../../middlewares/profileImageUpload');

const profileImageErrorHandler = require('../../middlewares/profileImageErrorHandler');

const {
    getProfile,
    updateProfile,
    requestEmailChange,
    verifyEmailChange,
    changePassword,
    uploadProfileImage,
    deleteProfileImage,
    deactivateAccount,
    getAddresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    getCoupons
} = require('../../controllers/customer/profileController');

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
// Deactivate customer account
router.patch('/account/deactivate', authMiddleware, deactivateAccount);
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
