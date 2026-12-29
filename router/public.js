const express = require("express");
const router = express.Router();
const wrapAsync = require("../util/wrapAsync");
const {
    validateContact,
    validateConsulting,
    validateReview
} = require("../middleware");
const publicController = require("../controllers/public");

router.get("/", wrapAsync(publicController.renderHome));
router.get("/about", publicController.renderAbout);

router
    .route("/contact")
    .get(publicController.renderContact)
    .post(validateContact, wrapAsync(publicController.submitContact));

router
    .route("/consulting")
    .get(publicController.renderConsulting)
    .post(validateConsulting, wrapAsync(publicController.submitConsulting));

router
    .route("/review")
    .get(wrapAsync(publicController.renderReviews))
    .post(validateReview, wrapAsync(publicController.submitReview));

router.get("/reviews", publicController.redirectReviewsAlias);

module.exports = router;
