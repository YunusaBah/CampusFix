import mongoose from "mongoose";

export const ISSUE_PRIORITIES = Object.freeze(["low", "medium", "high", "urgent"]);
export const ISSUE_STATUSES = Object.freeze(["pending", "under_review", "assigned", "in_progress", "resolved", "rejected"]);

const statusHistorySchema = new mongoose.Schema({
  status: { type: String, enum: ISSUE_STATUSES, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  note: { type: String, trim: true, maxlength: 500, default: "" },
  changedAt: { type: Date, default: Date.now },
}, { _id: false });

const assignmentHistorySchema = new mongoose.Schema({
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  note: { type: String, trim: true, maxlength: 500, default: "" },
  assignedAt: { type: Date, default: Date.now, required: true },
  releasedAt: { type: Date, default: null },
  releasedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  releaseNote: { type: String, trim: true, maxlength: 500, default: "" },
}, { _id: false });

const resolutionSchema = new mongoose.Schema({
  summary: { type: String, trim: true, minlength: 10, maxlength: 1000, required: true },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  resolvedAt: { type: Date, default: Date.now, required: true },
}, { _id: false });

const rejectionSchema = new mongoose.Schema({
  reason: { type: String, trim: true, minlength: 10, maxlength: 1000, required: true },
  rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  rejectedAt: { type: Date, default: Date.now, required: true },
}, { _id: false });

const imageSchema = new mongoose.Schema({
  url: { type: String, trim: true, maxlength: 2048, required: true },
  publicId: { type: String, trim: true, maxlength: 255, required: true },
}, { _id: false });

const issueSchema = new mongoose.Schema({
  ticketNumber: { type: String, trim: true, uppercase: true, immutable: true, required: true },
  title: { type: String, required: [true, "Issue title is required"], trim: true, minlength: 5, maxlength: 120 },
  description: { type: String, required: [true, "Issue description is required"], trim: true, minlength: 20, maxlength: 5000 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: [true, "Issue category is required"] },
  location: { type: String, required: [true, "Issue location is required"], trim: true, minlength: 2, maxlength: 160 },
  priority: { type: String, enum: ISSUE_PRIORITIES, default: "medium", required: true },
  status: { type: String, enum: ISSUE_STATUSES, default: "pending", required: true },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  assignmentHistory: { type: [assignmentHistorySchema], default: [] },
  resolution: { type: resolutionSchema, default: null },
  rejection: { type: rejectionSchema, default: null },
  image: { type: imageSchema, default: null },
  statusHistory: { type: [statusHistorySchema], default: [] },
}, { timestamps: true, versionKey: false });

issueSchema.pre("validate", function generateTicketNumber() {
  if (!this.ticketNumber && this._id) {
    const year = this._id.getTimestamp().getFullYear();
    this.ticketNumber = "CF-" + year + "-" + this._id.toString().slice(-12).toUpperCase();
  }
});

issueSchema.index({ ticketNumber: 1 }, { unique: true });
issueSchema.index({ reportedBy: 1, createdAt: -1 });
issueSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });
issueSchema.index({ status: 1, priority: 1, createdAt: -1 });
issueSchema.index({ category: 1, createdAt: -1 });

const Issue = mongoose.models.Issue || mongoose.model("Issue", issueSchema);
export default Issue;
