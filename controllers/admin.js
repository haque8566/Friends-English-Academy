const passport = require("passport");
const User = require("../model/user");
const Contact = require("../model/contact");
const Consulting = require("../model/consulting");
const Offer = require("../model/offer");
const Task = require("../model/task");
const TaskProgress = require("../model/taskProgress");
const Note = require("../model/note");
const Certificate = require("../model/certificates");
const FeeReceipt = require("../model/feeReceipt");
const Review = require("../model/review");
const { uploadToCloudinary, deleteFromCloudinary } = require("../cloudConfig");
const { getLocalDateString, cleanText } = require("../util/constants");

/** Renders the Admin Login page. */
module.exports.renderAdminLogin = (req, res) => {
    if (req.isAuthenticated() && req.user.role === "admin") {
        return res.redirect("/admin");
    }
    res.render("pages/admin-login");
};

/** Authenticates an admin user (promoting via ADMIN_SECRET_KEY if valid). */
module.exports.adminLogin = (req, res, next) => {
    const { adminSecret } = req.body;
    const adminKey = process.env.ADMIN_SECRET_KEY;

    passport.authenticate("local", (err, user) => {
        if (err) return next(err);

        if (!user) {
            req.flash("error", "Invalid email or password.");
            return res.redirect("/admin/login");
        }

        req.login(user, async (loginErr) => {
            if (loginErr) return next(loginErr);

            try {
                if (user.role !== "admin") {
                    if (adminSecret && adminKey && adminSecret.trim() === adminKey) {
                        user.role = "admin";
                        await user.save();
                    } else {
                        req.logout((logoutErr) => {
                            if (logoutErr) return next(logoutErr);
                            req.flash("error", "Access Denied: Invalid Admin Secret Key.");
                            res.redirect("/admin/login");
                        });
                        return;
                    }
                }

                user.lastLogin = new Date();
                user.loginCount = (user.loginCount || 0) + 1;
                if (!user.loginHistory) user.loginHistory = [];
                user.loginHistory.push({
                    loginAt: new Date(),
                    ip: req.ip || "Localhost"
                });

                await user.save();

                req.flash("success", `Welcome to Admin Portal, ${user.name}!`);
                delete req.session.redirectUrl;
                res.redirect("/admin");
            } catch (error) {
                next(error);
            }
        });
    })(req, res, next);
};

/** Renders the Admin Control Center dashboard. */
module.exports.renderDashboard = async (req, res) => {
    const [
        users,
        offers,
        contacts,
        consultings,
        tasks,
        notes,
        certificates,
        feeReceipts,
        reviews
    ] = await Promise.all([
        User.find({}).sort({ lastLogin: -1, createdAt: -1 }),
        Offer.find({}).sort({ createdAt: -1 }),
        Contact.find({}).sort({ createdAt: -1 }),
        Consulting.find({}).sort({ createdAt: -1 }),
        Task.find({}).sort({ date: -1, createdAt: -1 }),
        Note.find({}).sort({ date: -1, createdAt: -1 }),
        Certificate.find({}).sort({ createdAt: -1 }),
        FeeReceipt.find({}).sort({ createdAt: -1 }),
        Review.find({}).sort({ createdAt: -1 })
    ]);

    const todayDate = getLocalDateString();
    const selectedMonth = req.query.month || todayDate.slice(0, 7);

    const monthProgress = await TaskProgress.find({ month: selectedMonth });

    const students = users.filter((u) => u.role === "student");
    const studentAttendance = students
        .map((s) => {
            const studentRecords = monthProgress.filter(
                (p) => p.student.toString() === s._id.toString()
            );
            const daysSet = new Set(studentRecords.map((p) => p.date));
            const latestRecord = studentRecords.sort(
                (a, b) => new Date(b.completedAt) - new Date(a.completedAt)
            )[0];

            return {
                _id: s._id,
                name: s.name,
                email: s.email,
                phone: s.phone,
                daysStudied: daysSet.size,
                daysList: Array.from(daysSet).sort(),
                tasksCount: studentRecords.length,
                lastActive: latestRecord ? latestRecord.completedAt : null
            };
        })
        .sort((a, b) => b.daysStudied - a.daysStudied);

    res.render("pages/admin", {
        users,
        offers,
        contacts,
        consultings,
        tasks,
        notes,
        studentAttendance,
        certificates,
        feeReceipts,
        reviews,
        selectedMonth,
        todayDate
    });
};

/** Creates a new promotional offer. */
module.exports.createOffer = async (req, res) => {
    const { title, discount, description, code, validTill, badge } = req.body;

    const offer = new Offer({
        title,
        discount,
        description,
        code: code ? code.toUpperCase().trim() : "",
        validTill: validTill ? validTill.trim() : "",
        badge: badge && badge.trim().length > 0 ? badge.trim() : "Special Offer",
        createdBy: req.user._id,
        isActive: true
    });

    await offer.save();

    req.flash("success", `Offer "${offer.title}" created successfully!`);
    res.redirect("/admin");
};

/** Toggles an offer between Active and Paused. */
module.exports.toggleOffer = async (req, res) => {
    const offer = await Offer.findById(req.params.id);
    if (!offer) {
        req.flash("error", "Offer not found.");
        return res.redirect("/admin");
    }

    offer.isActive = !offer.isActive;
    await offer.save();

    req.flash("success", `Offer is now ${offer.isActive ? "Active" : "Paused"}.`);
    res.redirect("/admin");
};

/** Deletes an offer. */
module.exports.deleteOffer = async (req, res) => {
    const offer = await Offer.findById(req.params.id);
    if (!offer) {
        req.flash("error", "Offer not found.");
        return res.redirect("/admin");
    }

    await Offer.findByIdAndDelete(req.params.id);
    req.flash("success", "Offer deleted successfully.");
    res.redirect("/admin");
};

/** Updates a user's role directly (user, student, admin). */
module.exports.updateUserRole = async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    const allowedRoles = ["user", "student", "admin"];
    if (!role || !allowedRoles.includes(role)) {
        req.flash("error", "Invalid role selected. Allowed roles: user, student, admin.");
        return res.redirect("/admin");
    }

    if (req.user._id.toString() === id) {
        req.flash("error", "You cannot modify your own admin role.");
        return res.redirect("/admin");
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
        req.flash("error", "User not found.");
        return res.redirect("/admin");
    }

    const previousRole = targetUser.role || "user";
    targetUser.role = role;
    await targetUser.save();

    console.log(`Role Updated: ${targetUser.email} (${previousRole} -> ${targetUser.role})`);
    req.flash(
        "success",
        `Successfully updated ${targetUser.name}'s role to ${targetUser.role.toUpperCase()}.`
    );
    res.redirect("/admin");
};

/** Cycles a user's role between user -> student -> admin. */
module.exports.toggleUserRole = async (req, res) => {
    const { id } = req.params;

    if (req.user._id.toString() === id) {
        req.flash("error", "You cannot modify your own admin role.");
        return res.redirect("/admin");
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
        req.flash("error", "User not found.");
        return res.redirect("/admin");
    }

    const previousRole = targetUser.role || "user";
    if (previousRole === "user") {
        targetUser.role = "student";
    } else if (previousRole === "student") {
        targetUser.role = "admin";
    } else {
        targetUser.role = "user";
    }

    await targetUser.save();

    console.log(`Role Updated: ${targetUser.email}`, `${previousRole} -> ${targetUser.role}`);
    req.flash("success", `${targetUser.name} is now ${targetUser.role.toUpperCase()}.`);
    res.redirect("/admin");
};

/** Deletes a user account (excluding self). */
module.exports.deleteUser = async (req, res) => {
    const { id } = req.params;

    if (req.user._id.toString() === id) {
        req.flash("error", "You cannot delete your own admin account.");
        return res.redirect("/admin");
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
        req.flash("error", "User not found.");
        return res.redirect("/admin");
    }

    const userName = targetUser.name;
    await User.findByIdAndDelete(id);

    console.log(`User Deleted: ${targetUser.email}`);
    req.flash("success", `User "${userName}" has been deleted successfully.`);
    res.redirect("/admin");
};

/** Creates a daily practice task with an optional Cloudinary-hosted attachment. */
module.exports.createTask = async (req, res) => {
    const { level, date, category, title, description, hintOrResource, checklist } = req.body;

    if (!title || !description) {
        req.flash("error", "Task Title and Description are required.");
        return res.redirect("/admin#tasks-pane");
    }

    let attachment = null;
    if (req.file) {
        try {
            attachment = await uploadToCloudinary(req.file, "friends-english-academy/tasks");
        } catch (uploadErr) {
            req.flash("error", uploadErr.message || "Could not upload task attachment.");
            return res.redirect("/admin#tasks-pane");
        }
    }

    const checklistItems = checklist
        ? checklist
              .split("\n")
              .map((item) => item.trim())
              .filter((item) => item.length > 0)
        : [];

    const task = new Task({
        level: level || "a1-a2",
        date: date || getLocalDateString(),
        category: category || "Daily Challenge",
        title: title.trim(),
        description: description.trim(),
        hintOrResource: hintOrResource ? hintOrResource.trim() : "",
        checklist: checklistItems,
        attachment,
        createdBy: req.user._id
    });

    await task.save();

    req.flash(
        "success",
        `Daily Task "${task.title}" posted successfully for Level: ${task.level.toUpperCase()} on ${task.date}!`
    );
    res.redirect("/admin#tasks-pane");
};

/** Deletes a daily task, its progress records, and any Cloudinary attachment. */
module.exports.deleteTask = async (req, res) => {
    const { id } = req.params;
    const task = await Task.findById(id);

    if (!task) {
        req.flash("error", "Task not found.");
        return res.redirect("/admin#tasks-pane");
    }

    const taskTitle = task.title;
    await deleteFromCloudinary(task.attachment);
    await Task.findByIdAndDelete(id);
    await TaskProgress.deleteMany({ task: id });

    req.flash("success", `Task "${taskTitle}" deleted successfully.`);
    res.redirect("/admin#tasks-pane");
};

/** Creates a daily study note with optional Cloudinary PDF/Image/Audio attachment. */
module.exports.createNote = async (req, res) => {
    const { level, date, topic, title, content } = req.body;

    if (!title || (!content?.trim() && !req.file)) {
        req.flash("error", "Note Title and either written content or a study file are required.");
        return res.redirect("/admin#tasks-pane");
    }

    let attachment = null;
    if (req.file) {
        try {
            attachment = await uploadToCloudinary(req.file, "friends-english-academy/notes");
        } catch (uploadErr) {
            req.flash("error", uploadErr.message || "Could not upload study note file.");
            return res.redirect("/admin#tasks-pane");
        }
    }

    const note = new Note({
        level: level || "a1-a2",
        date: date || getLocalDateString(),
        topic: topic ? topic.trim() : "Daily Notes",
        title: title.trim(),
        content: content ? content.trim() : "",
        attachment,
        createdBy: req.user._id
    });

    await note.save();

    req.flash(
        "success",
        `Daily Study Note "${note.title}" published for ${note.level.toUpperCase()} on ${note.date}!`
    );
    res.redirect("/admin#tasks-pane");
};

/** Deletes a daily study note and cleans up its Cloudinary file if present. */
module.exports.deleteNote = async (req, res) => {
    const { id } = req.params;
    const note = await Note.findById(id);

    if (!note) {
        req.flash("error", "Study note not found.");
        return res.redirect("/admin#tasks-pane");
    }

    const noteTitle = note.title;
    await deleteFromCloudinary(note.attachment);
    await Note.findByIdAndDelete(id);

    req.flash("success", `Study note "${noteTitle}" deleted successfully.`);
    res.redirect("/admin#tasks-pane");
};

/** Issues a new official student certificate from the Admin Portal. */
module.exports.generateCertificate = async (req, res) => {
    const {
        username,
        level,
        dob,
        userId,
        grammar,
        listening,
        speaking,
        reading,
        overall,
        courseName,
        duration,
        awardedDate
    } = req.body;

    if (!username || !level || !dob) {
        req.flash("error", "Student name, course level, and date of birth are required.");
        return res.redirect("/admin#certificates-pane");
    }

    const count = await Certificate.countDocuments();
    const year = new Date().getFullYear();
    const certificateNo = `FEA/SE/${year}/${String(count + 1).padStart(3, "0")}`;

    const newCertificate = new Certificate({
        username: username.trim(),
        level: level.trim(),
        dob: new Date(dob),
        grammar: grammar || "B1",
        listening: listening || "A2",
        speaking: speaking || "A2",
        reading: reading || "A2",
        overall: overall || "A2",
        certificateNo,
        courseName: courseName ? courseName.trim() : "Spoken English Programme",
        levelDescription: Certificate.getLevelDescription(level),
        duration: duration ? duration.trim() : "13 Weeks",
        awardedDate: awardedDate ? new Date(awardedDate) : new Date(),
        user: userId && userId.trim() ? userId.trim() : null
    });

    await newCertificate.save();
    console.log(
        "Admin Issued Certificate:",
        newCertificate.certificateNo,
        "for",
        newCertificate.username
    );

    req.flash(
        "success",
        `Certificate successfully issued for ${newCertificate.username} (Cert No: ${newCertificate.certificateNo})!`
    );
    res.redirect("/admin#certificates-pane");
};

/** Updates an existing student certificate. */
module.exports.editCertificate = async (req, res) => {
    const { id } = req.params;
    const {
        username,
        level,
        dob,
        grammar,
        listening,
        speaking,
        reading,
        overall,
        certificateNo,
        courseName,
        duration
    } = req.body;

    const certificate = await Certificate.findById(id);
    if (!certificate) {
        req.flash("error", "Certificate not found.");
        return res.redirect("/admin#certificates-pane");
    }

    if (username) certificate.username = username.trim();
    if (level) {
        certificate.level = level.trim();
        certificate.levelDescription = Certificate.getLevelDescription(level);
    }
    if (dob) certificate.dob = new Date(dob);
    if (grammar) certificate.grammar = grammar;
    if (listening) certificate.listening = listening;
    if (speaking) certificate.speaking = speaking;
    if (reading) certificate.reading = reading;
    if (overall) certificate.overall = overall;
    if (certificateNo) certificate.certificateNo = certificateNo.trim();
    if (courseName) certificate.courseName = courseName.trim();
    if (duration) certificate.duration = duration.trim();

    await certificate.save();

    req.flash("success", `Certificate for "${certificate.username}" updated successfully!`);
    res.redirect("/admin#certificates-pane");
};

/** Deletes a student certificate. */
module.exports.deleteCertificate = async (req, res) => {
    const { id } = req.params;
    const cert = await Certificate.findByIdAndDelete(id);
    req.flash("success", `Certificate ${cert ? cert.certificateNo || "" : ""} deleted successfully.`);
    res.redirect("/admin#certificates-pane");
};

/**
 * Normalizes fee receipt form fields for both create and edit actions.
 */
function buildReceiptFields(body, existingReceipt = null) {
    const studentName = cleanText(body.studentName, existingReceipt ? existingReceipt.studentName : "");
    const tuitionFee =
        body.tuitionFee !== undefined && body.tuitionFee !== ""
            ? Number(body.tuitionFee) || 0
            : (existingReceipt ? existingReceipt.tuitionFee : 0);

    const studyMaterial = cleanText(body.studyMaterial, "NA");
    const discount = cleanText(body.discount, "0");
    const remaining = cleanText(body.remaining, "NA");
    const dueDate = cleanText(body.dueDate, "NA");

    const hasExplicitPaid = body.totalAmountPaid !== undefined && body.totalAmountPaid !== "";
    const totalAmountPaid = hasExplicitPaid
        ? Number(body.totalAmountPaid) || 0
        : FeeReceipt.calculateTotalPaid({ tuitionFee, studyMaterial, discount, remaining });

    // If admin edited student name without customizing the welcome note, keep the greeting in sync
    const oldDefaultNote = existingReceipt ? FeeReceipt.getDefaultNote(existingReceipt.studentName) : "";
    const incomingNote = typeof body.note === "string" ? body.note.trim() : "";
    const note =
        !incomingNote || (existingReceipt && incomingNote === oldDefaultNote)
            ? FeeReceipt.getDefaultNote(studentName)
            : incomingNote;

    return {
        invoiceNo: cleanText(body.invoiceNo, existingReceipt ? existingReceipt.invoiceNo : "").replace(/^#/, ""),
        invoiceDate: body.invoiceDate ? new Date(body.invoiceDate) : (existingReceipt ? existingReceipt.invoiceDate : new Date()),
        studentName,
        studentPhone: cleanText(body.studentPhone, existingReceipt ? existingReceipt.studentPhone : ""),
        batchTiming: cleanText(body.batchTiming, existingReceipt ? existingReceipt.batchTiming : "9:00 AM - 10:30 AM"),
        status: cleanText(body.status, existingReceipt ? existingReceipt.status : "Enrolled"),
        planEnrolled: cleanText(body.planEnrolled, existingReceipt ? existingReceipt.planEnrolled : "1-Month Plan"),
        cefrLevel: cleanText(body.cefrLevel, existingReceipt ? existingReceipt.cefrLevel : "A1-A2"),
        startDate: body.startDate ? new Date(body.startDate) : (existingReceipt ? existingReceipt.startDate : new Date()),
        endDate: body.endDate ? new Date(body.endDate) : null,
        tuitionFee,
        studyMaterial,
        discount,
        remaining,
        dueDate,
        totalAmountPaid,
        note
    };
}

/** Generates a new student Fee Receipt / Invoice from the Admin Portal. */
module.exports.createFeeReceipt = async (req, res) => {
    const fields = buildReceiptFields(req.body);

    if (!fields.studentName || !fields.studentPhone) {
        req.flash("error", "Student Name and Mobile Number are required for a fee receipt.");
        return res.redirect("/admin#receipts-pane");
    }

    if (!fields.invoiceNo) {
        const count = await FeeReceipt.countDocuments();
        fields.invoiceNo = String(301 + count);
    }

    const receipt = new FeeReceipt({
        ...fields,
        user: cleanText(req.body.userId) || null,
        createdBy: req.user._id
    });

    await receipt.save();
    req.flash("success", `Fee Receipt #${receipt.invoiceNo} generated for ${receipt.studentName}!`);
    res.redirect("/admin#receipts-pane");
};

/** Updates an existing fee receipt. */
module.exports.editFeeReceipt = async (req, res) => {
    const receipt = await FeeReceipt.findById(req.params.id);
    if (!receipt) {
        req.flash("error", "Fee receipt not found.");
        return res.redirect("/admin#receipts-pane");
    }

    const updatedFields = buildReceiptFields(req.body, receipt);
    Object.assign(receipt, updatedFields);

    await receipt.save();
    req.flash("success", `Fee Receipt #${receipt.invoiceNo} updated successfully!`);
    res.redirect("/admin#receipts-pane");
};

/** Deletes a fee receipt. */
module.exports.deleteFeeReceipt = async (req, res) => {
    const receipt = await FeeReceipt.findByIdAndDelete(req.params.id);
    req.flash(
        "success",
        `Fee Receipt ${receipt ? "#" + receipt.invoiceNo : ""} deleted successfully.`
    );
    res.redirect("/admin#receipts-pane");
};

/** Toggles public visibility of a student review. */
module.exports.toggleReview = async (req, res) => {
    const { id } = req.params;
    const review = await Review.findById(id);
    if (!review) {
        req.flash("error", "Review not found.");
        return res.redirect("/admin#reviews-pane");
    }

    review.isApproved = !review.isApproved;
    await review.save();

    req.flash(
        "success",
        `Review by "${review.name}" is now ${review.isApproved ? "Visible on website" : "Hidden from website"}.`
    );
    res.redirect("/admin#reviews-pane");
};

/** Deletes a student review. */
module.exports.deleteReview = async (req, res) => {
    const { id } = req.params;
    const review = await Review.findByIdAndDelete(id);
    req.flash(
        "success",
        `Review by "${review ? review.name : "Student"}" deleted successfully.`
    );
    res.redirect("/admin#reviews-pane");
};
