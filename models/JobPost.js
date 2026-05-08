const mongoose = require("mongoose");
const jobPostSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Job title is required"],
    trim: true,
  },
  company: {
    type: String,
    required: [true, "Company name is required"],
    trim: true,
  },
  description: {
    type: String,
    required: [true, "Job description is required"],
  },
  requirements: {
    type: [String],
    required: [true, "At least one requirement is needed"],
    default: [],
  },
  location: {
    type: String,
    required: [true, "Location is required"],
    trim: true,
  },
});
jobPostSchema.add({
  type: {
    type: String,
    enum: ["full-time", "part-time", "internship"],
    required: [true, "Job type is required"],
  },
  salary: {
    type: Number,
    default: null,
  },
  category: {
    type: String,
    enum: ["Frontend", "Backend", "AI/ML", "DevOps", "Data Engineering", "Other"],
    default: "Other",
  },
  totalSlots: {
    type: Number,
    required: [true, "Total slots is required"],
    min: [1, "Must have at least one slot"],
  },
  status: {
    type: String,
    enum: ["open", "closed"],
    default: "open",
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: [true, "Recruiter reference is required"],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const JobPost = mongoose.model("JobPost", jobPostSchema);
module.exports = JobPost;