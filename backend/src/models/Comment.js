import mongoose from "mongoose";

// A comment belongs to one issue and one authenticated account. The author is
// immutable so ownership and audit history cannot be rewritten by clients.
const commentSchema = new mongoose.Schema({
  issue: { type: mongoose.Schema.Types.ObjectId, ref: "Issue", required: true, immutable: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  body: { type: String, required: [true, "Comment text is required"], trim: true, minlength: 2, maxlength: 2000 },
}, { timestamps: true, versionKey: false });

commentSchema.index({ issue: 1, createdAt: 1 });
commentSchema.index({ author: 1, createdAt: -1 });

const Comment = mongoose.models.Comment || mongoose.model("Comment", commentSchema);
export default Comment;
