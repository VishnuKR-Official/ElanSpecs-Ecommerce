const express = require('express');

const router = express.Router();

const adminAuthMiddleware = require('../../middlewares/adminAuthMiddleware');

const adminDashboardController = require('../../controllers/admin/adminDashboardController');

// Protected admin dashboard
router.get(
    '/',
    adminAuthMiddleware,
    adminDashboardController
);

module.exports = router;