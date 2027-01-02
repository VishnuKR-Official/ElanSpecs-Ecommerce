const express = require('express');
const router = express.Router();

const supportRequestValidator = require('../../validators/customer/supportValidator');
const validateRequest = require('../../middlewares/validateRequest');
const {
    submitSupportRequest,
    getResolvedIssues
} = require('../../controllers/customer/supportController');

// Submit a customer support inquiry (public so blocked/deactivated users can reach support)
router.post(
    '/',
    supportRequestValidator,
    validateRequest,
    submitSupportRequest
);

// View resolved support issues and admin replies for a given email
router.get('/resolved', getResolvedIssues);

module.exports = router;
