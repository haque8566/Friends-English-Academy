const express = require("express");
const router = express.Router();
const wrapAsync = require("../util/wrapAsync");
const { isStudentOrAdmin } = require("../middleware");
const { handleSingleUpload } = require("../cloudConfig");
const practiceController = require("../controllers/practice");

router.get("/", practiceController.redirectToDefaultLevel);
router.get("/:level", isStudentOrAdmin, wrapAsync(practiceController.renderPracticeRoom));
router.post(
    "/:level/tasks/:taskId/complete",
    isStudentOrAdmin,
    handleSingleUpload("submissionFile", (req) => `/practice/${req.params.level || "a1-a2"}`),
    wrapAsync(practiceController.completeTask)
);

module.exports = router;
