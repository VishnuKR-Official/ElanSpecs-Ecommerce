
const {
    getCustomerProfile,
    updateCustomerProfile,
    changeCustomerPassword,
    uploadCustomerProfileImage,
    deleteCustomerProfileImage,
    deactivateCustomerAccount,
    getCustomerAddresses,
    addCustomerAddress,
    updateCustomerAddress,
    deleteCustomerAddress,
    setDefaultCustomerAddress,
    getCustomerCoupons,
    requestEmailChange: requestEmailChangeService,
    verifyEmailChange: verifyEmailChangeService
} = require('../../services/customer/profileService');
const { COOKIE_NAMES } = require('../../constants');



// Get customer profile
const getProfile = async (req, res) => {
    try {
        const profile = await getCustomerProfile(req.user.id);

        return res.status(200).json({
            success: true,
            data: profile
        });
    } catch (error) {
        console.error('GET CUSTOMER PROFILE ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to retrieve your profile.'
        });
    }
};

// Update customer profile
const updateProfile = async (req, res) => {
    try {
        const profile = await updateCustomerProfile(
            req.user.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully.',
            data: profile
        });
    } catch (error) {
        console.error('UPDATE CUSTOMER PROFILE ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to update your profile.',
            ...(error.errors ? { errors: error.errors } : {})
        });
    }
};


// Change an existing password or set the first password
const changePassword = async (req, res) => {
    try {
        const result = await changeCustomerPassword(
            req.user.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Your password has been saved successfully.',
            data: result
        });
    } catch (error) {
        console.error('CHANGE CUSTOMER PASSWORD ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to update your password.'
        });
    }
};

// Upload or replace customer profile image
const uploadProfileImage = async (req, res) => {
    try {
        const result = await uploadCustomerProfileImage(
            req.user.id,
            req.file.buffer
        );

        return res.status(200).json({
            success: true,
            message: 'Profile image uploaded successfully.',
            data: result
        });
    } catch (error) {
        console.error('UPLOAD PROFILE IMAGE ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to upload your profile image.'
        });
    }
};

// Delete customer profile image
const deleteProfileImage = async (req, res) => {
    try {
        const result = await deleteCustomerProfileImage(req.user.id);

        return res.status(200).json({
            success: true,
            message: 'Profile image deleted successfully.',
            data: result
        });
    } catch (error) {
        console.error('DELETE PROFILE IMAGE ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to delete your profile image.'
        });
    }
};


// Deactivate customer account
const deactivateAccount = async (req, res) => {
    try {
        await deactivateCustomerAccount(req.user.id);

        res.clearCookie(COOKIE_NAMES.CUSTOMER_TOKEN, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production'
        });

        return res.status(200).json({
            success: true,
            message: 'Your ELAN account has been deactivated.'
        });
    } catch (error) {
        console.error('DEACTIVATE CUSTOMER ACCOUNT ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to deactivate your account. Please try again.'
        });
    }
};

// =========================================
// CUSTOMER DELIVERY ADDRESS CONTROLLERS
// =========================================

// Get all saved addresses
const getAddresses = async (req, res) => {
    try {
        const addresses = await getCustomerAddresses(req.user.id);

        return res.status(200).json({
            success: true,
            data: addresses
        });
    } catch (error) {
        console.error('GET CUSTOMER ADDRESSES ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to retrieve your delivery addresses.'
        });
    }
};

// Add a new address
const addAddress = async (req, res) => {
    try {
        const addresses = await addCustomerAddress(req.user.id, req.body);

        return res.status(201).json({
            success: true,
            message: 'Delivery address added successfully.',
            data: addresses
        });
    } catch (error) {
        console.error('ADD CUSTOMER ADDRESS ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to add your delivery address.'
        });
    }
};

// Update an existing address
const updateAddress = async (req, res) => {
    try {
        const addresses = await updateCustomerAddress(
            req.user.id,
            req.params.addressId,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Delivery address updated successfully.',
            data: addresses
        });
    } catch (error) {
        console.error('UPDATE CUSTOMER ADDRESS ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to update your delivery address.'
        });
    }
};

// Delete an existing address
const deleteAddress = async (req, res) => {
    try {
        const addresses = await deleteCustomerAddress(
            req.user.id,
            req.params.addressId
        );

        return res.status(200).json({
            success: true,
            message: 'Delivery address deleted successfully.',
            data: addresses
        });
    } catch (error) {
        console.error('DELETE CUSTOMER ADDRESS ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to delete your delivery address.'
        });
    }
};

// Set an address as the default
const setDefaultAddress = async (req, res) => {
    try {
        const addresses = await setDefaultCustomerAddress(
            req.user.id,
            req.params.addressId
        );

        return res.status(200).json({
            success: true,
            message: 'Default delivery address updated successfully.',
            data: addresses
        });
    } catch (error) {
        console.error('SET DEFAULT ADDRESS ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to update your default delivery address.'
        });
    }
};


const requestEmailChange = async (req, res) => {
    try {
        await requestEmailChangeService(req.user.id, req.body.newEmail);

        return res.status(200).json({
            success: true,
            message: 'Verification code sent to your new email address.'
        });
    } catch (error) {
        console.error('REQUEST EMAIL CHANGE ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to request an email change.'
        });
    }
};

const verifyEmailChange = async (req, res) => {
    try {
        const data = await verifyEmailChangeService(
            req.user.id,
            req.body.otp
        );

        return res.status(200).json({
            success: true,
            message: 'Email address updated successfully.',
            data
        });
    } catch (error) {
        console.error('VERIFY EMAIL CHANGE ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to verify your new email address.'
        });
    }
};

// Get coupons assigned to the customer
const getCoupons = async (req, res) => {
    try {
        const coupons = await getCustomerCoupons(req.user.id);

        return res.status(200).json({
            success: true,
            data: coupons
        });
    } catch (error) {
        console.error('GET CUSTOMER COUPONS ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to retrieve your coupons.'
        });
    }
};

module.exports = {
    getProfile,
    updateProfile,
    changePassword,
    requestEmailChange,
    verifyEmailChange,
    uploadProfileImage,
    deleteProfileImage,
    deactivateAccount,
    getAddresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    getCoupons
};
