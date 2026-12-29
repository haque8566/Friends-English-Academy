const passport = require("passport");
const User = require("../model/user");

/** Renders the Sign Up tab on the authentication page. */
module.exports.renderSignup = (req, res) => {
    if (req.isAuthenticated()) {
        req.flash("success", "You are already signed in!");
        return res.redirect(req.user.role === "admin" ? "/admin" : "/");
    }
    res.render("pages/signin", { activeTab: "signup" });
};

/** Registers a new user and logs them in. */
module.exports.signup = async (req, res, next) => {
    try {
        const { name, email, phone, password, adminSecret } = req.body;
        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            req.flash(
                "error",
                "An account with this email is already registered. Please sign in."
            );
            return res.redirect("/signin");
        }

        const userCount = await User.countDocuments();
        const adminKey = process.env.ADMIN_SECRET_KEY || "admin123";
        let role = "user";

        if ((adminSecret && adminSecret.trim() === adminKey) || userCount === 0) {
            role = "admin";
        }

        const newUser = new User({
            name: name.trim(),
            email: normalizedEmail,
            phone: phone ? phone.trim() : "",
            role,
            lastLogin: new Date(),
            loginCount: 1,
            loginHistory: [
                {
                    loginAt: new Date(),
                    ip: req.ip || "Localhost"
                }
            ]
        });

        const registeredUser = await User.register(newUser, password);
        console.log("New user registered:", registeredUser.email, "Role:", registeredUser.role);

        req.login(registeredUser, (err) => {
            if (err) return next(err);
            if (role === "admin") {
                req.flash(
                    "success",
                    `Welcome Admin ${registeredUser.name}! Your admin account is now active.`
                );
                return res.redirect("/admin");
            }
            req.flash(
                "success",
                `Welcome to Friends English Academy, ${registeredUser.name}!`
            );
            res.redirect("/");
        });
    } catch (err) {
        console.error("Signup error:", err);
        req.flash("error", err.message || "Registration failed. Please try again.");
        res.redirect("/signup");
    }
};

/** Renders the Sign In page. */
module.exports.renderSignin = (req, res) => {
    if (req.isAuthenticated()) {
        req.flash("success", "You are already signed in!");
        return res.redirect(req.user.role === "admin" ? "/admin" : "/");
    }
    const activeTab = req.query.tab === "signup" ? "signup" : "signin";
    res.render("pages/signin", { activeTab });
};

/** Authenticates a user via Passport local strategy and records login metadata. */
module.exports.signin = (req, res, next) => {
    const { email } = req.body;
    const normalizedEmail = (email || "").trim().toLowerCase();

    console.log("Login attempt received for email:", normalizedEmail);

    passport.authenticate("local", (err, user, info) => {
        if (err) {
            console.error("Auth internal error:", err);
            return next(err);
        }

        if (!user) {
            console.log(
                "Login failed. Reason:",
                info ? info.message : "User not found or password mismatch"
            );
            req.flash("error", "Invalid email or password. Please check your credentials.");
            return res.redirect("/signin");
        }

        req.login(user, async (loginErr) => {
            if (loginErr) return next(loginErr);

            try {
                user.lastLogin = new Date();
                user.loginCount = (user.loginCount || 0) + 1;
                if (!user.loginHistory) user.loginHistory = [];
                user.loginHistory.push({
                    loginAt: new Date(),
                    ip: req.ip || "Localhost"
                });
                await user.save();
            } catch (logErr) {
                console.error("Failed to update user login log:", logErr);
            }

            console.log("User logged in successfully:", user.email, "Role:", user.role);

            const roleMsg = user.role === "admin" ? " (Admin)" : "";
            req.flash("success", `Welcome back, ${user.name}${roleMsg}!`);

            let redirectUrl = req.session.redirectUrl;
            delete req.session.redirectUrl;

            if (redirectUrl && redirectUrl.startsWith("/admin") && user.role !== "admin") {
                redirectUrl = "/";
            }

            res.redirect(redirectUrl || (user.role === "admin" ? "/admin" : "/"));
        });
    })(req, res, next);
};

/** Signs out the current user. */
module.exports.logout = (req, res, next) => {
    req.logout((err) => {
        if (err) return next(err);
        req.flash("success", "You have successfully signed out. See you soon!");
        res.redirect("/");
    });
};
