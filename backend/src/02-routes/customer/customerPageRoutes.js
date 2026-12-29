
const express = require("express");
const router = express.Router();
const {
    noCache,
    redirectIfCustomerAuthenticated,
    requireCustomerPageAuth
} = require("../../03-middlewares/sessionCacheMiddleware");

router.use(noCache);

// Customer signup page
router.get("/signup", redirectIfCustomerAuthenticated, (req, res) => {
    res.render("customer/auth/signup");
});

// Email OTP verification page
router.get("/verify-otp", redirectIfCustomerAuthenticated, (req, res) => {
    res.render("customer/auth/verify-otp");
});

// Customer login page
router.get("/login", redirectIfCustomerAuthenticated, (req, res) => {
    res.render("customer/auth/login");
});

// Forgot password page (kept accessible for logged-in users who forgot their current password)
router.get("/forgot-password", (req, res) => {
    res.render("customer/auth/forgot-password");
});

// Reset password page
router.get("/reset-password", (req, res) => {
    res.render("customer/auth/reset-password");
});

// First-time password setup for admin-created accounts
router.get("/set-password", redirectIfCustomerAuthenticated, (req, res) => {
    res.render("customer/auth/set-password");
});

// Customer profile dashboard
router.get("/account", requireCustomerPageAuth, (req, res) => {
    res.render("customer/profile/index", {
        googleClientId: process.env.GOOGLE_CLIENT_ID
    });
});

// Customer Support Page
router.get('/contact', (req, res) => {
    res.render('customer/contact/index');
});

module.exports = router;
