const express = require("express");
const router = express.Router();
const wrapAsync = require("../util/wrapAsync");
const { validateSignup, validateSignin } = require("../middleware");
const authController = require("../controllers/auth");

router
    .route("/signup")
    .get(authController.renderSignup)
    .post(validateSignup, wrapAsync(authController.signup));

router
    .route("/signin")
    .get(authController.renderSignin)
    .post(validateSignin, authController.signin);

router.get("/logout", authController.logout);

module.exports = router;
