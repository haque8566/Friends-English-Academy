const cloudinary = require("cloudinary").v2;
const multer = require("multer");

const cloudName = process.env.CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUD_API_KEY || process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUD_API_SECRET || process.env.CLOUDINARY_API_SECRET;

if (cloudName && apiKey && apiSecret) {
    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret
    });
}

const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/x-wav",
    "audio/mp4",
    "audio/x-m4a",
    "audio/ogg",
    "audio/webm",
    "text/plain"
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE_BYTES },
    fileFilter: (req, file, cb) => {
        if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
            return cb(null, true);
        }
        cb(new Error("Unsupported file type. Allowed: JPG, PNG, WEBP, PDF, MP3, WAV, M4A, OGG, TXT."));
    }
});

/**
 * Returns true when Cloudinary credentials are available in environment variables.
 */
function isCloudinaryConfigured() {
    return Boolean(cloudName && apiKey && apiSecret);
}

/**
 * Express middleware wrapper for single-file Multer uploads that flashes errors cleanly.
 */
function handleSingleUpload(fieldName, fallbackRedirect) {
    const middleware = upload.single(fieldName);
    return (req, res, next) => {
        middleware(req, res, (err) => {
            if (!err) return next();
            const message =
                err.code === "LIMIT_FILE_SIZE"
                    ? "File is too large. Maximum allowed size is 10 MB."
                    : err.message || "File upload failed.";
            req.flash("error", message);
            const target =
                typeof fallbackRedirect === "function"
                    ? fallbackRedirect(req)
                    : fallbackRedirect;
            return res.redirect(target || "/");
        });
    };
}

/**
 * Streams an in-memory Multer file buffer to Cloudinary and returns normalized attachment metadata.
 */
function uploadToCloudinary(file, folder = "friends-english-academy") {
    if (!file) return Promise.resolve(null);
    if (!isCloudinaryConfigured()) {
        return Promise.reject(
            new Error("Cloudinary is not configured. Set CLOUD_NAME, CLOUD_API_KEY, and CLOUD_API_SECRET in .env.")
        );
    }

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder,
                resource_type: "auto",
                use_filename: true,
                unique_filename: true
            },
            (error, result) => {
                if (error) {
                    console.error("Cloudinary upload error:", error.message || error);
                    return reject(error);
                }
                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                    resourceType: result.resource_type || "image",
                    originalName: file.originalname,
                    mimeType: file.mimetype
                });
            }
        );
        stream.end(file.buffer);
    });
}

/**
 * Deletes a previously uploaded Cloudinary asset if credentials and publicId are present.
 */
async function deleteFromCloudinary(attachment) {
    if (!attachment || !attachment.publicId || !isCloudinaryConfigured()) return;
    try {
        await cloudinary.uploader.destroy(attachment.publicId, {
            resource_type: attachment.resourceType || "image"
        });
    } catch (err) {
        console.error("Cloudinary cleanup error:", err.message);
    }
}

module.exports = {
    cloudinary,
    upload,
    isCloudinaryConfigured,
    handleSingleUpload,
    uploadToCloudinary,
    deleteFromCloudinary
};
