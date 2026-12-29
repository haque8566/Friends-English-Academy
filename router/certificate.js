const express = require("express");
const router = express.Router();
const wrapAsync = require("../util/wrapAsync");
const { isLoggedIn } = require("../middleware");
const certificateController = require("../controllers/certificate");

router.get("/", isLoggedIn, wrapAsync(certificateController.renderCertificatePortal));
router.get("/form", isLoggedIn, certificateController.redirectToPortal);
router.post("/generate", isLoggedIn, wrapAsync(certificateController.generateCertificate));
router.post("/search", isLoggedIn, wrapAsync(certificateController.searchCertificate));
router.get("/verify/:id", wrapAsync(certificateController.verifyCertificate));
router.get("/:id", isLoggedIn, wrapAsync(certificateController.viewCertificate));

module.exports = router;
