import mongoose from "mongoose";

export const ISSUE_PRIORITIES = Object.freeze(["low", "medium", "high", "urgent"]);
export const ISSUE_STATUSES = Object.freeze([
  "pending",
  "under_review",
  "assigned",
  "in_progress",
  "resolved",
  "rejected",
]);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ISSUE_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    note: { type: String, trim: true, maxlength: 500, default: "" },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true, maxlength: 2048, required: true },
    publicId: { type: String, trim: true, maxlength: 255, required: true },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Issue title is required"],
      trim: true,
      minlength: [5, "Issue title must contain at least 5 characters"],
      maxlength: [120, "Issue title cannot exceed 120 characters"],
    },
    description: {
      type: String,
      required: [true, "Issue description is required"],
      trim: true,
      minlength: [20, "Please provide at least 20 characters of detail"],
      maxlength: [5000, "Issue description cannot exceed 5000 characters"],
    },
    // Kept as a validated label until the dedicated Category component is added.
    category: {
      type: String,
      required: [true, "Issue category is required"],
      trim: true,
      minlength: [2, "Category must contain at least 2 characters"],
      maxlength: [50, "Category cannot exceed 50 characters"],
    },
    location: {
      type: String,
      required: [true, "Issue location is required"],
      trim: true,
      minlength: [2, "Location must contain at least 2 characters"],
      maxlength: [160, "Location cannot exceed 160 characters"],
    },
    priority: {
      type: String,
      enum: {
        values: ISSUE_PRIORITIES,
        message: "Priority must be low, medium, high or urgent",
      },
      default: "medium",
      required: true,
    },
    status: {
      type: String,
      enum: {
        values: ISSUE_STATUSES,
        message: "Issue status is invalid",
      },
      default: "pending",
      required: true,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "The reporting user is required"],
      immutable: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    image: { type: imageSchema, default: null },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true, versionKey: false }
);

// Indexes support the common student, staff, admin and dashboard queries.
issueSchema.index({ reportedBy: 1, createdAt: -1 });
issueSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });
issueSchema.index({ status: 1, priority: 1, createdAt: -1 });
issueSchema.index({ category: 1, createdAt: -1 });

const Issue = mongoose.models.Issue || mongoose.model("Issue", issueSchema);
export default Issue;
