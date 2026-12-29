const Note = require("../model/note");
const { getLocalDateString, LEVEL_CONFIG } = require("../util/constants");

/** Renders the main Study Notes hub showing level cards and today's notes count. */
module.exports.renderNotesHub = async (req, res) => {
    const todayDate = getLocalDateString();
    let todayNotesCount = 0;

    if (req.user && (req.user.role === "student" || req.user.role === "admin")) {
        try {
            todayNotesCount = await Note.countDocuments({ date: todayDate });
        } catch (err) {
            console.error("Could not count today's notes:", err.message);
        }
    }

    res.render("pages/note.ejs", {
        user: req.user,
        todayDate,
        todayNotesCount
    });
};

/** Renders the Daily Study Notes room for a given CEFR level (today + archive). */
module.exports.renderLevelNotes = async (req, res) => {
    const { level } = req.params;
    const levelConfig = LEVEL_CONFIG[level];

    if (!levelConfig) {
        req.flash("error", "Invalid learning level selected.");
        return res.redirect("/notes");
    }

    const todayDate = getLocalDateString();
    const selectedDate = req.query.date ? req.query.date.trim() : "";

    const allNotes = await Note.find({
        level: { $in: [level, "all"] }
    }).sort({ date: -1, createdAt: -1 });

    const todayNotes = selectedDate
        ? allNotes.filter((n) => n.date === selectedDate)
        : allNotes.filter((n) => n.date === todayDate);

    const previousNotes = selectedDate
        ? allNotes.filter((n) => n.date !== selectedDate)
        : allNotes.filter((n) => n.date !== todayDate);

    res.render("pages/daily-notes", {
        currentLevel: level,
        levelConfig,
        LEVEL_CONFIG,
        todayDate,
        selectedDate,
        todayNotes,
        previousNotes
    });
};
