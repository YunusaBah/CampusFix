import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Issue from "../models/Issue.js";
import AppError from "../utils/AppError.js";

const idOf = (value) => String(value?._id ?? value?.id ?? value);
const ensureId = (id, label = "comment") => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(`The supplied ${label} identifier is invalid`, 400, "INVALID_IDENTIFIER");
  }
};
const ensureFound = (value, message, code) => {
  if (!value) throw new AppError(message, 404, code);
  return value;
};

const canAccessIssue = (issue, user) => {
  if (user.role === "admin") return true;
  if (user.role === "student") return idOf(issue.reportedBy) === idOf(user);
  return user.role === "maintenance" && issue.assignedTo && idOf(issue.assignedTo) === idOf(user);
};

export const createCommentService = ({ commentModel = Comment, issueModel = Issue } = {}) => {
  const getAccessibleIssue = async (issueId, user) => {
    ensureId(issueId, "issue");
    const issue = ensureFound(await issueModel.findById(issueId), "Issue was not found", "ISSUE_NOT_FOUND");
    if (!canAccessIssue(issue, user)) {
      throw new AppError("You do not have permission to access this issue's comments", 403, "FORBIDDEN");
    }
    return issue;
  };

  const listByIssue = async (issueId, user, filters) => {
    await getAccessibleIssue(issueId, user);
    const { page, limit, sort } = filters;
    const direction = sort === "newest" ? -1 : 1;
    const query = commentModel.find({ issue: issueId })
      .sort({ createdAt: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("author", "name email role");
    const [comments, total] = await Promise.all([
      query,
      commentModel.countDocuments({ issue: issueId }),
    ]);
    return {
      comments,
      pagination: {
        page, limit, total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  };

  const create = async (issueId, input, user) => {
    const issue = await getAccessibleIssue(issueId, user);
    return commentModel.create({
      issue: issue._id,
      author: user._id ?? user.id,
      body: input.body,
    });
  };

  const update = async (commentId, input, user) => {
    ensureId(commentId);
    const comment = ensureFound(
      await commentModel.findById(commentId),
      "Comment was not found",
      "COMMENT_NOT_FOUND",
    );
    if (user.role !== "admin" && idOf(comment.author) !== idOf(user)) {
      throw new AppError("You can only edit your own comments", 403, "FORBIDDEN");
    }
    comment.body = input.body;
    await comment.save();
    return comment;
  };

  const remove = async (commentId, user) => {
    ensureId(commentId);
    const comment = ensureFound(
      await commentModel.findById(commentId),
      "Comment was not found",
      "COMMENT_NOT_FOUND",
    );
    if (user.role !== "admin" && idOf(comment.author) !== idOf(user)) {
      throw new AppError("You can only delete your own comments", 403, "FORBIDDEN");
    }
    await comment.deleteOne();
    return { id: idOf(comment) };
  };

  return Object.freeze({ listByIssue, create, update, remove });
};

const commentService = createCommentService();
export default commentService;
