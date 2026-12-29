const express = require('express');

const router = express.Router();

const adminAuthMiddleware = require('../../03-middlewares/adminAuthMiddleware');

const adminDashboardController = require('../../05-controllers/admin/adminDashboardController');

// Protected admin dashboard
router.get(
    '/',
    adminAuthMiddleware,
    adminDashboardController
);

module.exports = router;