const mongoose = require("mongoose");

const feeReceiptSchema = new mongoose.Schema({
    invoiceNo: {
        type: String,
        required: true,
        trim: true
    },
    invoiceDate: {
        type: Date,
        default: Date.now
    },
    studentName: {
        type: String,
        required: true,
        trim: true
    },
    studentPhone: {
        type: String,
        required: true,
        trim: true
    },
    batchTiming: {
        type: String,
        default: "9:00 AM - 10:30 AM",
        trim: true
    },
    status: {
        type: String,
        default: "Enrolled",
        trim: true
    },
    planEnrolled: {
        type: String,
        default: "1-Month Plan",
        trim: true
    },
    cefrLevel: {
        type: String,
        default: "A1-A2",
        trim: true
    },
    startDate: {
        type: Date,
        default: Date.now
    },
    endDate: {
        type: Date
    },
    tuitionFee: {
        type: Number,
        default: 0
    },
    studyMaterial: {
        type: String,
        default: "NA",
        trim: true
    },
    discount: {
        type: String,
        default: "0",
        trim: true
    },
    remaining: {
        type: String,
        default: "NA",
        trim: true
    },
    dueDate: {
        type: String,
        default: "NA",
        trim: true
    },
    totalAmountPaid: {
        type: Number,
        default: 0
    },
    note: {
        type: String,
        trim: true,
        default: ""
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

/**
 * Computes totalAmountPaid from tuitionFee, optional numeric studyMaterial, discount, and remaining.
 */
function calculateTotalPaid({ tuitionFee, studyMaterial, discount, remaining }) {
    const tuition = Number(tuitionFee) || 0;
    const material = /^\d+(\.\d+)?$/.test(String(studyMaterial || "").trim())
        ? Number(studyMaterial)
        : 0;
    const disc = /^\d+(\.\d+)?$/.test(String(discount || "").trim())
        ? Number(discount)
        : 0;
    const rem = /^\d+(\.\d+)?$/.test(String(remaining || "").trim())
        ? Number(remaining)
        : 0;
    return Math.max(0, tuition + material - disc - rem);
}

/**
 * Builds the default welcome note shown on the fee receipt.
 */
function getDefaultNote(studentName) {
    const name = (studentName || "Student").trim();
    return `Welcome, ${name}\nWe're delighted to have you with us. Keep learning, keep growing, and let's make this journey enjoyable, meaningful, and successful together. We look forward to supporting you throughout your learning journey!`;
}

const FeeReceipt = mongoose.model("FeeReceipt", feeReceiptSchema);
FeeReceipt.calculateTotalPaid = calculateTotalPaid;
FeeReceipt.getDefaultNote = getDefaultNote;

module.exports = FeeReceipt;
