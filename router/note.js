const express = require("express");
const router = express.Router();
const wrapAsync = require("../util/wrapAsync");
const { isLoggedIn, isStudentOrAdmin } = require("../middleware");
const noteController = require("../controllers/note");

router.get("/", isLoggedIn, wrapAsync(noteController.renderNotesHub));
router.get("/:level", isStudentOrAdmin, wrapAsync(noteController.renderLevelNotes));

module.exports = router;
