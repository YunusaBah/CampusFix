import mongoose from "mongoose";
import Issue from "../models/Issue.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import AppError from "../utils/AppError.js";

const idOf = (value) => String(value?._id ?? value?.id ?? value);
const canReadIssue = (issue, user) => {
  if (user.role === "admin") return true;
  if (user.role === "student") return idOf(issue.reportedBy) === idOf(user);
  return user.role === "maintenance" && issue.assignedTo && idOf(issue.assignedTo) === idOf(user);
};
const ensureValidIssueId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError("The supplied issue identifier is invalid", 400, "INVALID_IDENTIFIER");
};
const ensureIssueFound = (issue) => {
  if (!issue) throw new AppError("Issue was not found", 404, "ISSUE_NOT_FOUND");
  return issue;
};

export const createIssueService = ({ issueModel = Issue, userModel = User, categoryModel = Category } = {}) => {
  const ensureActiveCategory = async (id) => {
    if (!mongoose.isValidObjectId(id)) throw new AppError("A valid issue category is required", 422, "INVALID_CATEGORY");
    const category = await categoryModel.findOne({ _id: id, isActive: true });
    if (!category) throw new AppError("The selected category is unavailable", 422, "INVALID_CATEGORY");
  };

  const create = async (input, user) => {
    await ensureActiveCategory(input.category);
    return issueModel.create({
      ...input,
      reportedBy: user._id ?? user.id,
      status: "pending",
      statusHistory: [{ status: "pending", changedBy: user._id ?? user.id, note: "Issue submitted" }],
    });
  };

  const list = async (user, filters) => {
    const query = {};
    if (user.role === "student") query.reportedBy = user._id ?? user.id;
    if (user.role === "maintenance") query.assignedTo = user._id ?? user.id;
    if (filters.status) query.status = filters.status;
    if (filters.priority) query.priority = filters.priority;
    if (filters.category) query.category = filters.category;
    if (filters.search) {
      const escaped = filters.search.replace(/[.*+?^\u0024{}()|[\]\\]/g, "\\$&");
      query.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } },
        { location: { $regex: escaped, $options: "i" } },
      ];
    }
    const { page, limit } = filters;
    const sort = filters.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
    const [items, total] = await Promise.all([
      issueModel.find(query).sort(sort).skip((page - 1) * limit).limit(limit)
        .populate("reportedBy", "name email").populate("assignedTo", "name email")
        .populate("category", "name slug color icon")
        .populate("resolution.resolvedBy", "name email").populate("rejection.rejectedBy", "name email"),
      issueModel.countDocuments(query),
    ]);
    return {
      issues: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total, hasPreviousPage: page > 1 },
    };
  };

  const getById = async (issueId, user) => {
    ensureValidIssueId(issueId);
    const issue = ensureIssueFound(await issueModel.findById(issueId)
      .populate("reportedBy", "name email").populate("assignedTo", "name email")
      .populate("category", "name slug color icon")
      .populate("resolution.resolvedBy", "name email").populate("rejection.rejectedBy", "name email"));
    if (!canReadIssue(issue, user)) throw new AppError("You do not have permission to view this issue", 403, "FORBIDDEN");
    return issue;
  };

  const update = async (issueId, input, user) => {
    ensureValidIssueId(issueId);
    const issue = ensureIssueFound(await issueModel.findById(issueId));
    const isOwner = idOf(issue.reportedBy) === idOf(user);
    if (user.role !== "admin" && !(user.role === "student" && isOwner && issue.status === "pending")) {
      throw new AppError("You cannot edit this issue", 403, "FORBIDDEN");
    }
    if (input.category !== undefined) await ensureActiveCategory(input.category);
    Object.assign(issue, input);
    await issue.save();
    return issue;
  };

  const remove = async (issueId, user) => {
    ensureValidIssueId(issueId);
    const issue = ensureIssueFound(await issueModel.findById(issueId));
    const isOwner = idOf(issue.reportedBy) === idOf(user);
    if (user.role !== "admin" && !(user.role === "student" && isOwner && issue.status === "pending")) {
      throw new AppError("You cannot delete this issue", 403, "FORBIDDEN");
    }
    await issue.deleteOne();
    return { id: idOf(issue) };
  };

  const assignmentWorkload = async () => {
    const staff = await userModel.find({ role: "maintenance", isActive: true })
      .select("name email").sort({ name: 1 }).lean();
    const counts = await issueModel.aggregate([
      { $match: { status: { $in: ["assigned", "in_progress"] }, assignedTo: { $ne: null } } },
      { $group: { _id: "$assignedTo", activeIssues: { $sum: 1 }, inProgress: { $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] } }, assigned: { $sum: { $cond: [{ $eq: ["$status", "assigned"] }, 1, 0] } } } },
    ]);
    const byStaff = new Map(counts.map((item) => [idOf(item._id), item]));
    return staff.map((member) => {
      const workload = byStaff.get(idOf(member._id));
      return { staff: member, activeIssues: workload?.activeIssues ?? 0, assigned: workload?.assigned ?? 0, inProgress: workload?.inProgress ?? 0 };
    });
  };

  const assign = async (issueId, maintenanceUserId, actor, note = "") => {
    ensureValidIssueId(issueId);
    if (!mongoose.isValidObjectId(maintenanceUserId)) throw new AppError("A valid maintenance staff identifier is required", 400, "INVALID_IDENTIFIER");
    const issue = ensureIssueFound(await issueModel.findById(issueId));
    const staff = await userModel.findOne({ _id: maintenanceUserId, role: "maintenance", isActive: true });
    if (!staff) throw new AppError("An active maintenance staff account was not found", 404, "MAINTENANCE_USER_NOT_FOUND");
    if (!["pending", "under_review", "assigned"].includes(issue.status)) {
      throw new AppError("Only pending, reviewed or already assigned issues can be assigned", 409, "INVALID_ISSUE_STATE");
    }
    if (issue.status === "assigned" && issue.assignedTo && idOf(issue.assignedTo) === idOf(staff)) {
      throw new AppError("This issue is already assigned to that staff member", 409, "ALREADY_ASSIGNED");
    }

    const now = new Date();
    const currentAssignment = issue.assignmentHistory?.at(-1);
    if (issue.assignedTo && currentAssignment && !currentAssignment.releasedAt) {
      currentAssignment.releasedAt = now;
      currentAssignment.releasedBy = actor._id ?? actor.id;
      currentAssignment.releaseNote = "Reassigned to another maintenance staff member";
    }
    issue.assignedTo = staff._id;
    issue.status = "assigned";
    issue.assignmentHistory.push({ assignedTo: staff._id, assignedBy: actor._id ?? actor.id, assignedAt: now, note });
    issue.statusHistory.push({
      status: "assigned",
      changedBy: actor._id ?? actor.id,
      note: note || (currentAssignment ? "Issue reassigned to maintenance staff" : "Issue assigned to maintenance staff"),
    });
    await issue.save();
    return issue;
  };

  const updateStatus = async (issueId, { status, note = "" }, user) => {
    ensureValidIssueId(issueId);
    const issue = ensureIssueFound(await issueModel.findById(issueId));
    const allowedTransitions = {
      pending: ["under_review", "rejected"],
      under_review: ["rejected"],
      assigned: ["in_progress", "under_review"],
      in_progress: ["resolved"],
      resolved: [],
      rejected: [],
    };
    if (!allowedTransitions[issue.status]?.includes(status)) {
      throw new AppError(`Cannot change issue status from ${issue.status} to ${status}`, 409, "INVALID_STATUS_TRANSITION");
    }
    const isAdmin = user.role === "admin";
    const isAssignedStaff = user.role === "maintenance" && issue.assignedTo && idOf(issue.assignedTo) === idOf(user);
    if (!isAdmin && !isAssignedStaff) throw new AppError("Only an administrator or the assigned maintenance staff can update status", 403, "FORBIDDEN");
    if (!isAdmin && !["in_progress", "resolved"].includes(status)) throw new AppError("Maintenance staff cannot perform this status transition", 403, "FORBIDDEN");

    if (["resolved", "rejected"].includes(status) && note.trim().length < 10) {
      throw new AppError("A resolution summary or rejection reason of at least 10 characters is required", 422, "WORKFLOW_NOTE_REQUIRED");
    }

    const actorId = user._id ?? user.id;
    const now = new Date();
    if (status === "resolved") {
      issue.resolution = { summary: note.trim(), resolvedBy: actorId, resolvedAt: now };
    }
    if (status === "rejected") {
      issue.rejection = { reason: note.trim(), rejectedBy: actorId, rejectedAt: now };
    }
    issue.status = status;
    if (status === "under_review" && issue.assignedTo) {
      const currentAssignment = issue.assignmentHistory?.at(-1);
      if (currentAssignment && !currentAssignment.releasedAt) {
        currentAssignment.releasedAt = now;
        currentAssignment.releasedBy = actorId;
        currentAssignment.releaseNote = note || "Assignment released for reassessment";
      }
      issue.assignedTo = null;
    }
    issue.statusHistory.push({ status, changedBy: actorId, note });
    await issue.save();
    return issue;
  };

  return Object.freeze({ create, list, getById, update, remove, assign, updateStatus, assignmentWorkload });
};

const issueService = createIssueService();
export default issueService;
