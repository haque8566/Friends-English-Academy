const mongoose = require("mongoose");

const attachmentSubSchema = new mongoose.Schema(
    {
        url: { type: String, trim: true },
        publicId: { type: String, trim: true },
        resourceType: { type: String, trim: true, default: "image" },
        originalName: { type: String, trim: true },
        mimeType: { type: String, trim: true }
    },
    { _id: false }
);

const noteSchema = new mongoose.Schema({
    level: {
        type: String,
        enum: ["a1-a2", "b1-b2", "c1-c2", "all"],
        required: true,
        default: "a1-a2"
    },
    date: {
        type: String, // Format: YYYY-MM-DD
        required: true,
        index: true
    },
    topic: {
        type: String,
        default: "Daily Notes",
        trim: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    content: {
        type: String,
        default: "",
        trim: true
    },
    attachment: {
        type: attachmentSubSchema,
        default: null
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Note", noteSchema);
