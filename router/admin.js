const express = require("express");
const router = express.Router();
const wrapAsync = require("../util/wrapAsync");
const { isAdmin, validateSignin, validateOffer } = require("../middleware");
const { handleSingleUpload } = require("../cloudConfig");
const adminController = require("../controllers/admin");

// Admin Login
router
    .route("/login")
    .get(adminController.renderAdminLogin)
    .post(validateSignin, adminController.adminLogin);

// Dashboard
router.get("/", isAdmin, wrapAsync(adminController.renderDashboard));

// Offers
router.post("/offers", isAdmin, validateOffer, wrapAsync(adminController.createOffer));
router.post("/offers/:id/toggle", isAdmin, wrapAsync(adminController.toggleOffer));
router.post("/offers/:id/delete", isAdmin, wrapAsync(adminController.deleteOffer));

// User Role Management & Deletion
router.post("/users/:id/role", isAdmin, wrapAsync(adminController.updateUserRole));
router.post("/users/:id/toggle-role", isAdmin, wrapAsync(adminController.toggleUserRole));
router.post("/users/:id/delete", isAdmin, wrapAsync(adminController.deleteUser));

// Daily Tasks (with optional Cloudinary attachment)
router.post(
    "/tasks",
    isAdmin,
    handleSingleUpload("attachment", "/admin#tasks-pane"),
    wrapAsync(adminController.createTask)
);
router.post("/tasks/:id/delete", isAdmin, wrapAsync(adminController.deleteTask));

// Daily Study Notes (with optional Cloudinary PDF/Image/Audio upload)
router.post(
    "/notes",
    isAdmin,
    handleSingleUpload("attachment", "/admin#tasks-pane"),
    wrapAsync(adminController.createNote)
);
router.post("/notes/:id/delete", isAdmin, wrapAsync(adminController.deleteNote));

// Certificates Management
router.post("/certificates/generate", isAdmin, wrapAsync(adminController.generateCertificate));
router.post("/certificates/:id/edit", isAdmin, wrapAsync(adminController.editCertificate));
router.post("/certificates/:id/delete", isAdmin, wrapAsync(adminController.deleteCertificate));

// Fee Receipts Management
router.post("/fee-receipts/generate", isAdmin, wrapAsync(adminController.createFeeReceipt));
router.post("/fee-receipts/:id/edit", isAdmin, wrapAsync(adminController.editFeeReceipt));
router.post("/fee-receipts/:id/delete", isAdmin, wrapAsync(adminController.deleteFeeReceipt));

// Reviews Management
router.post("/reviews/:id/toggle", isAdmin, wrapAsync(adminController.toggleReview));
router.post("/reviews/:id/delete", isAdmin, wrapAsync(adminController.deleteReview));

module.exports = router;
