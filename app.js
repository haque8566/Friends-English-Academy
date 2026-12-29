require("dotenv").config();

const express = require("express");
const app = express();
const path = require("path");
const mongoose = require("mongoose");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const flash = require("connect-flash");
const passport = require("passport");
const methodOverride = require("method-override");

// Models
const User = require("./model/user");

// Routers
const publicRoutes = require("./router/public");
const authRoutes = require("./route/auth");
const noteRoutes = require("./router/note");
const adminRoutes = require("./router/admin");
const practiceRoutes = require("./router/practice");
const certificateRoutes = require("./router/certificate");
const feeReceiptRoutes = require("./router/feeReceipt");

// Utils
const ExpressError = require("./util/ExpressError");

const MONGO_URI =
    process.env.MONGO_URI || "mongodb://127.0.0.1:27017/friend-english-academy";

mongoose
    .connect(MONGO_URI)
    .then(() => {
        console.log("Connected to MongoDB successfully!");
    })
    .catch((err) => {
        console.error("MongoDB connection error:", err.message);
    });

// View Engine
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// Parsers & Method Override
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));

// Session Configuration
const sessionConfig = {
    secret: process.env.SESSION_SECRET || "friendsenglishacademysecretkey2024",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000
    }
};

app.use(session(sessionConfig));
app.use(flash());

// Passport Configuration
app.use(passport.initialize());
app.use(passport.session());

passport.use(User.createStrategy());
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Global Locals Middleware
app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currentUser = req.user;
    next();
});

app.get("/fee", (req, res) => {
    res.render("pages/feerecipt.ejs");
});

// Routes
app.use("/", publicRoutes);
app.use("/", authRoutes);
app.use("/notes", noteRoutes);
app.use("/admin", adminRoutes);
app.use("/practice", practiceRoutes);
app.use("/certificate", certificateRoutes);
app.use("/fee-receipt", feeReceiptRoutes);
app.get("/form", (req, res) => res.redirect("/certificate"));

// 404 Handler
app.use((req, res, next) => {
    next(new ExpressError(404, "Page Not Found"));
});

// Global Error Handler
app.use((err, req, res, next) => {
    const { statusCode = 500, message = "Something went wrong!" } = err;
    console.error(`[${req.method} ${req.originalUrl}] Error (${statusCode}):`, err.stack || message);
    if (res.headersSent) return next(err);
    res.status(statusCode).render("pages/error", { statusCode, message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
