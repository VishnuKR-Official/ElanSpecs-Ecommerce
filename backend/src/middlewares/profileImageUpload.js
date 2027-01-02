
const multer = require("multer");
const { fileTypeFromBuffer } = require("file-type");

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const allowedExtensions = [
    "jpg",
    "png",
    "webp"
];

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
        const error = new Error("Only JPEG, PNG, and WebP images are allowed.");
        error.statusCode = 400;
        return cb(error);
    }

    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    }
});

const validateProfileImage = async (req, res, next) => {
    try {
        if (!req.file) {
            const error = new Error("Please select a profile image.");
            error.statusCode = 400;
            throw error;
        }

        if (!req.file.buffer || req.file.buffer.length === 0) {
            const error = new Error("The selected image file is empty.");
            error.statusCode = 400;
            throw error;
        }

        const fileType = await fileTypeFromBuffer(req.file.buffer);

        if (
            !fileType ||
            !allowedExtensions.includes(fileType.ext) ||
            !allowedMimeTypes.includes(fileType.mime)
        ) {
            const error = new Error("Invalid image file. Please upload a JPEG, PNG, or WebP image.");
            error.statusCode = 400;
            throw error;
        }

        next();
    } catch (error) {
        next(error);
    }
};

module.exports = {
    upload,
    validateProfileImage
};
