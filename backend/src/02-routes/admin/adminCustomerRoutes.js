
const express = require('express');

const router = express.Router();

const adminAuthMiddleware = require('../../03-middlewares/adminAuthMiddleware');

const adminCustomerController = require('../../05-controllers/admin/adminCustomerController');

const adminCreateCustomerValidator = require('../../04-validators/admin/adminCreateCustomerValidator');
const validateRequest = require('../../03-middlewares/validateRequest');

// Protected customer management page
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

// Permanently delete customer
router.post(
    '/:id/delete',
    adminAuthMiddleware,
    adminCustomerController.removeCustomer
);

module.exports = router;
