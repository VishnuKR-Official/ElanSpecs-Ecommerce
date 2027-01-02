const express = require('express');
const router = express.Router();

const adminAuthMiddleware = require('../../middlewares/adminAuthMiddleware');
const adminCustomerController = require('../../controllers/admin/adminCustomerController');
const adminCreateCustomerValidator = require('../../validators/admin/adminCreateCustomerValidator');
const validateRequest = require('../../middlewares/validateRequest');

// Customer directory
router.get(
    '/',
    adminAuthMiddleware,
    adminCustomerController.list
);

// Live customer presence data
router.get(
    '/presence',
    adminAuthMiddleware,
    adminCustomerController.getCustomerPresence
);

// Create a new customer account
router.post(
    '/create',
    adminAuthMiddleware,
    adminCreateCustomerValidator,
    validateRequest,
    adminCustomerController.createCustomerHandler
);

// Block or unblock customer
router.post(
    '/:id/status',
    adminAuthMiddleware,
    adminCustomerController.changeCustomerStatus
);

module.exports = router;
