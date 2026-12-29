const express = require("express");
const router = express.Router();
const wrapAsync = require("../util/wrapAsync");
const { isLoggedIn } = require("../middleware");
const feeReceiptController = require("../controllers/feeReceipt");

router.get("/", isLoggedIn, wrapAsync(feeReceiptController.renderFeeReceiptPortal));
router.post("/search", isLoggedIn, wrapAsync(feeReceiptController.searchFeeReceipt));
router.get("/:id", isLoggedIn, wrapAsync(feeReceiptController.viewFeeReceipt));

module.exports = router;
