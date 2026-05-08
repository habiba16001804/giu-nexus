const mongoose = require("mongoose");


const applicationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",       // The job-seeker applicant
    required: [true, "Applicant reference is required"],
  },
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "JobPost",    // The job being applied to
    required: [true, "Job reference is required"],
  },
});
// ─────────────────────────────────────────────
// LAILA — Application Constraints & Status
// ─────────────────────────────────────────────
applicationSchema.add({
  coverLetter: {
    type: String,
    default: "", // Optional field
  },
  status: {
    type: String,
    enum: ["pending", "shortlisted", "rejected"],
    default: "pending",
  },
  appliedAt: {
    type: Date,
    default: Date.now,
  },
});

// ── Unique Compound Index ──────────────────────
// Prevents a student from applying to the same job twice.
applicationSchema.index({ user: 1, job: 1 }, { unique: true });
module.exports = mongoose.model("Application", applicationSchema);