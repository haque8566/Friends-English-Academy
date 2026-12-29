const FeeReceipt = require("../model/feeReceipt");
const { escapeRegex } = require("../util/constants");

/** Renders the Student Fee Receipt Portal with their linked receipts and search form. */
module.exports.renderFeeReceiptPortal = async (req, res) => {
    let userReceipts = [];
    try {
        const orConditions = [{ user: req.user._id }];
        if (req.user && req.user.phone) {
            orConditions.push({ studentPhone: req.user.phone.trim() });
        }
        if (req.user && req.user.name) {
            orConditions.push({
                studentName: new RegExp("^" + escapeRegex(req.user.name.trim()) + "$", "i")
            });
        }
        userReceipts = await FeeReceipt.find({ $or: orConditions }).sort({ createdAt: -1 });
    } catch (e) {
        console.error("Could not fetch user fee receipts:", e);
    }

    res.render("pages/feereceipt-portal", { userReceipts });
};

/** Looks up a fee receipt by Invoice Number and Student Phone. */
module.exports.searchFeeReceipt = async (req, res) => {
    const { invoiceNo, studentPhone } = req.body;

    if (!invoiceNo || !studentPhone) {
        req.flash("error", "Please enter both Invoice Number and Registered Mobile Number.");
        return res.redirect("/fee-receipt");
    }

    const cleanInvoice = invoiceNo.trim().replace(/^#/, "");
    const cleanPhone = studentPhone.trim();

    const receipt = await FeeReceipt.findOne({
        invoiceNo: new RegExp("^" + escapeRegex(cleanInvoice) + "$", "i"),
        studentPhone: cleanPhone
    });

    if (!receipt) {
        req.flash(
            "error",
            `No fee receipt found for Invoice #${cleanInvoice} and Phone "${cleanPhone}".`
        );
        return res.redirect("/fee-receipt");
    }

    if (!req.session.verifiedReceipts) req.session.verifiedReceipts = [];
    if (!req.session.verifiedReceipts.includes(receipt._id.toString())) {
        req.session.verifiedReceipts.push(receipt._id.toString());
    }

    res.redirect(`/fee-receipt/${receipt._id}`);
};

/** Renders the printable/downloadable A4 Fee Receipt page. */
module.exports.viewFeeReceipt = async (req, res) => {
    const receipt = await FeeReceipt.findById(req.params.id);

    if (!receipt) {
        req.flash("error", "Fee receipt not found.");
        return res.redirect("/fee-receipt");
    }

    const isAdminUser = req.user && req.user.role === "admin";
    const userPhone = req.user && req.user.phone ? req.user.phone.trim() : "";
    const userName = req.user && req.user.name ? req.user.name.trim().toLowerCase() : "";
    const isLinkedUser =
        (receipt.user && req.user && receipt.user.toString() === req.user._id.toString()) ||
        (userPhone && receipt.studentPhone === userPhone) ||
        (userName && receipt.studentName && receipt.studentName.trim().toLowerCase() === userName);
    const isVerifiedInSession =
        Array.isArray(req.session.verifiedReceipts) &&
        req.session.verifiedReceipts.includes(receipt._id.toString());

    if (!isAdminUser && !isLinkedUser && !isVerifiedInSession) {
        req.flash("error", "Please verify using Invoice Number and Mobile Number to view this receipt.");
        return res.redirect("/fee-receipt");
    }

    res.render("pages/feerecipt", { receipt });
};
