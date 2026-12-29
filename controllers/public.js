const Offer = require("../model/offer");
const Contact = require("../model/contact");
const Consulting = require("../model/consulting");
const Review = require("../model/review");

const INITIAL_REVIEWS = [
    {
        name: "Mohd Aamir",
        rating: 5,
        course: "Spoken English Programme",
        comment:
            "Joining Friends' English Academy was the best decision for my career! Iftekhar sir is an amazing mentor. He gave us daily speaking practice and removed all my hesitation. Now I can speak fluently in job interviews."
    },
    {
        name: "Priya Sharma",
        rating: 5,
        course: "Beginner to Elementary (A1 - A2)",
        comment:
            "I used to feel very nervous speaking in front of people. The small batches and friendly atmosphere made learning English fun and stress-free. Highly recommended to everyone!"
    },
    {
        name: "Zeeshan Khan",
        rating: 5,
        course: "Intermediate to Advanced (B1 - B2)",
        comment:
            "The group discussions and vocabulary sessions every Friday and Saturday are top notch. My grammar concepts and pronunciation improved drastically within 2 months."
    },
    {
        name: "Sana Parveen",
        rating: 5,
        course: "Spoken English Programme",
        comment:
            "Very supportive teachers and practical environment. Instead of just memorizing grammar rules, we actually speak English in every single class. Thank you Friends' English Academy!"
    }
];

/** Renders the home page with active offers. */
module.exports.renderHome = async (req, res) => {
    let activeOffers = [];
    try {
        activeOffers = await Offer.find({ isActive: true }).sort({ createdAt: -1 });
    } catch (e) {
        console.error("Could not fetch offers for homepage:", e.message);
    }
    res.render("pages/index.ejs", { activeOffers });
};

/** Renders the About Us page. */
module.exports.renderAbout = (req, res) => {
    res.render("pages/about");
};

/** Renders the Contact Us page. */
module.exports.renderContact = (req, res) => {
    res.render("pages/contact");
};

/** Saves a student enquiry from the Contact Us form. */
module.exports.submitContact = async (req, res) => {
    const { name, phone, email, course, message } = req.body;
    const newContact = new Contact({ name, phone, email, course, message });
    await newContact.save();

    req.flash(
        "success",
        "Thank you! Your enquiry has been received. Our counselor will contact you shortly."
    );
    res.redirect("/contact");
};

/** Renders the Free Consultation booking page. */
module.exports.renderConsulting = (req, res) => {
    res.render("pages/consulting");
};

/** Saves a free consultation booking request. */
module.exports.submitConsulting = async (req, res) => {
    const { name, phone, email, level, timing, message } = req.body;
    const newConsultation = new Consulting({ name, phone, email, level, timing, message });
    await newConsultation.save();

    req.flash(
        "success",
        "Thank you! Your free consultation request has been booked. We will get in touch soon."
    );
    res.redirect("/consulting");
};

/** Renders approved student reviews and rating summary, seeding initial reviews if empty. */
module.exports.renderReviews = async (req, res) => {
    try {
        const count = await Review.countDocuments();
        if (count === 0) {
            await Review.insertMany(INITIAL_REVIEWS);
        }
    } catch (seedErr) {
        console.error("Could not check/seed reviews:", seedErr.message);
    }

    const reviews = await Review.find({ isApproved: true }).sort({ createdAt: -1 });

    let avgRating = "5.0";
    if (reviews.length > 0) {
        const sum = reviews.reduce((acc, r) => acc + (r.rating || 5), 0);
        avgRating = (sum / reviews.length).toFixed(1);
    }

    res.render("pages/review", {
        reviews,
        avgRating,
        totalReviews: reviews.length
    });
};

/** Redirects /reviews to /review. */
module.exports.redirectReviewsAlias = (req, res) => {
    res.redirect("/review");
};

/** Saves a submitted student review. */
module.exports.submitReview = async (req, res) => {
    const { name, rating, course, comment } = req.body;

    const newReview = new Review({
        name: name.trim(),
        rating: Number(rating) || 5,
        course: course ? course.trim() : "Spoken English Programme",
        comment: comment.trim(),
        user: req.user ? req.user._id : null,
        isApproved: true
    });

    await newReview.save();

    req.flash(
        "success",
        "Thank you! Your review has been submitted successfully and is now live on our website."
    );
    res.redirect("/review");
};
