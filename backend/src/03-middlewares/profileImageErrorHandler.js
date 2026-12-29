
const multer = require('multer');

const profileImageErrorHandler = (error, req, res, next) => {
    if (!error) {
        return next();
    }

    console.error('PROFILE IMAGE UPLOAD ERROR:', error.message);

    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: 'Image size must not exceed 5 MB.'
            });
        }

        if (error.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
                success: false,
                message: 'Please upload only one profile image.'
            });
        }

        return res.status(400).json({
            success: false,
            message: 'Unable to process the uploaded image.'
        });
    }

    if (error.statusCode) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message
        });
    }

    if (
        error.message ===
        'Only JPEG, PNG, and WebP images are allowed.'
    ) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    return res.status(500).json({
        success: false,
        message: 'Unable to upload your profile image.'
    });
};

module.exports = profileImageErrorHandler;
