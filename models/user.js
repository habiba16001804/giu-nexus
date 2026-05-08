const mongoose = require("mongoose");

// ─────────────────────────────────────────────
// ARWA — User Core Fields
// ─────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true,
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: [true, "Password is required"],
  },
  role: {
    type: String,
    enum: ["jobSeeker", "recruiter", "admin"],
    default: "jobSeeker",
  },
});

// ─────────────────────────────────────────────
// MARIAM — User Metadata / Logic Fields
// ─────────────────────────────────────────────
userSchema.add({
  profilePicture: {
    type: String, // URL
    default: null,
  },
  bio: {
    type: String,
    default: "",
  },
  skills: {
    type: [String], // AI extracted skills
    default: [],
  },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// ─────────────────────────────────────────────
// EXPORT MODEL
// ─────────────────────────────────────────────
const User = mongoose.model("User", userSchema);
module.exports = User;