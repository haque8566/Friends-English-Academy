/**
 * Returns local calendar date formatted as YYYY-MM-DD.
 */
function getLocalDateString(d = new Date()) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

const LEVEL_CONFIG = {
    "a1-a2": {
        code: "a1-a2",
        name: "A1 – A2",
        subtitle: "Beginner Level Practice",
        notesSubtitle: "Beginner Level Daily Study Notes",
        badge: "Beginner",
        themeColor: "#2563eb",
        icon: "fa-book-open",
        description:
            "Practice foundational grammar, essential daily vocabulary, simple sentences, and everyday conversations."
    },
    "b1-b2": {
        code: "b1-b2",
        name: "B1 – B2",
        subtitle: "Intermediate Level Practice",
        notesSubtitle: "Intermediate Level Daily Study Notes",
        badge: "Intermediate",
        themeColor: "#dc2626",
        icon: "fa-graduation-cap",
        description:
            "Improve conversational fluency, complex sentence structures, listening comprehension, and structured writing."
    },
    "c1-c2": {
        code: "c1-c2",
        name: "C1 – C2",
        subtitle: "Advanced Level Practice",
        notesSubtitle: "Advanced Level Daily Study Notes",
        badge: "Advanced",
        themeColor: "#7c3aed",
        icon: "fa-award",
        description:
            "Master native-level expressions, idioms, advanced presentation skills, critical reading, and professional communication."
    }
};

/**
 * Escapes special regex characters so user input can be matched safely.
 */
function escapeRegex(text) {
    if (!text) return "";
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Trims string input and returns a fallback when empty.
 */
function cleanText(val, fallback = "") {
    const trimmed = typeof val === "string" ? val.trim() : "";
    return trimmed || fallback;
}

module.exports = {
    getLocalDateString,
    escapeRegex,
    cleanText,
    LEVEL_CONFIG
};
