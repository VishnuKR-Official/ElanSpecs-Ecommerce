const signupService = require("../../06-services/customer/signupService");

const signupController = async (req, res) => {
  try {
    const user = await signupService(req.body);

    return res.status(201).json({
      success: true,
      message: "Account created successfully. Please verify your email.",
      data: user,
    });
  } catch (error) {
    console.error('SIGNUP ERROR:', error);
    // Handle duplicate database entries
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0];

      return res.status(409).json({
        success: false,
        message:
          field === "phone"
            ? "This phone number is already registered."
            : "An account with this email already exists.",
      });
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Something went wrong. Please try again.",
    });
  }
};

module.exports = signupController;
