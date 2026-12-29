const Task = require("../model/task");
const TaskProgress = require("../model/taskProgress");
const { uploadToCloudinary } = require("../cloudConfig");
const { getLocalDateString, LEVEL_CONFIG } = require("../util/constants");

/** Redirects /practice to the beginner A1-A2 practice room. */
module.exports.redirectToDefaultLevel = (req, res) => {
    res.redirect("/practice/a1-a2");
};

/** Renders the daily practice room and monthly attendance progress for a level. */
module.exports.renderPracticeRoom = async (req, res) => {
    const { level } = req.params;
    const levelConfig = LEVEL_CONFIG[level];

    if (!levelConfig) {
        req.flash("error", "Invalid learning level selected.");
        return res.redirect("/practice/a1-a2");
    }

    const todayDate = getLocalDateString();
    const currentMonth = todayDate.slice(0, 7);

    const allTasks = await Task.find({
        level: { $in: [level, "all"] }
    }).sort({ date: -1, createdAt: -1 });

    const todayTasks = allTasks.filter((t) => t.date === todayDate);
    const previousTasks = allTasks.filter((t) => t.date !== todayDate);

    const studentProgressList = await TaskProgress.find({
        student: req.user._id
    });

    const completedTaskIdSet = new Set(
        studentProgressList.map((p) => p.task.toString())
    );

    const progressMap = {};
    studentProgressList.forEach((p) => {
        progressMap[p.task.toString()] = p;
    });

    const monthProgressList = studentProgressList.filter(
        (p) => p.month === currentMonth
    );

    const studiedDaysSet = new Set(monthProgressList.map((p) => p.date));
    const studiedDaysCount = studiedDaysSet.size;
    const studiedDaysList = Array.from(studiedDaysSet).sort();
    const isStudiedToday = studiedDaysSet.has(todayDate);

    res.render("pages/practice", {
        currentLevel: level,
        levelConfig,
        LEVEL_CONFIG,
        todayDate,
        currentMonth,
        todayTasks,
        previousTasks,
        completedTaskIdSet,
        progressMap,
        studiedDaysCount,
        studiedDaysList,
        isStudiedToday
    });
};

/** Marks a daily task complete for the current student with optional Cloudinary submission file. */
module.exports.completeTask = async (req, res) => {
    const { level, taskId } = req.params;
    const { submissionText } = req.body;

    const task = await Task.findById(taskId);
    if (!task) {
        req.flash("error", "Practice task not found.");
        return res.redirect(`/practice/${level}`);
    }

    const existing = await TaskProgress.findOne({
        student: req.user._id,
        task: taskId
    });

    if (existing) {
        req.flash("success", "You have already completed this task!");
        return res.redirect(`/practice/${level}`);
    }

    let submissionFile = null;
    if (req.file) {
        try {
            submissionFile = await uploadToCloudinary(
                req.file,
                "friends-english-academy/practice-submissions"
            );
        } catch (uploadErr) {
            req.flash("error", uploadErr.message || "Could not upload attachment to Cloudinary.");
            return res.redirect(`/practice/${level}`);
        }
    }

    const todayDate = getLocalDateString();
    const currentMonth = todayDate.slice(0, 7);

    const progress = new TaskProgress({
        student: req.user._id,
        task: taskId,
        level: task.level,
        date: todayDate,
        month: currentMonth,
        submissionText: submissionText ? submissionText.trim() : "",
        submissionFile
    });

    await progress.save();

    req.flash(
        "success",
        `Awesome job! "${task.title}" marked as completed. Today's study day has been counted!`
    );
    res.redirect(`/practice/${level}`);
};
