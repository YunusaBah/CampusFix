import Issue from "../models/Issue.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import { ISSUE_STATUSES, ISSUE_PRIORITIES } from "../models/Issue.js";
import AppError from "../utils/AppError.js";

const idOf = (value) => String(value?._id ?? value?.id ?? value);

/**
 * Dashboard queries are scoped on the server from the authenticated account.
 * The aggregation returns zero-cost grouped summaries in one database roundtrip;
 * recent records are fetched separately so Mongoose can safely populate references.
 */
export const createDashboardService = ({
  issueModel = Issue,
  userModel = User,
  categoryModel = Category,
} = {}) => {
  const getSummary = async (user) => {
    if (!user || !["student", "admin", "maintenance"].includes(user.role)) {
      throw new AppError("A supported account role is required", 403, "FORBIDDEN");
    }

    const match = {};
    if (user.role === "student") match.reportedBy = user._id ?? user.id;
    if (user.role === "maintenance") match.assignedTo = user._id ?? user.id;

    const categoryCollection = categoryModel.collection?.name ?? "categories";
    const [facets] = await issueModel.aggregate([
      { $match: match },
      {
        $facet: {
          byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
          byCategory: [
            { $group: { _id: "$category", count: { $sum: 1 } } },
            { $lookup: { from: categoryCollection, localField: "_id", foreignField: "_id", as: "category" } },
            { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
            { $project: { _id: 0, categoryId: "$_id", name: { $ifNull: ["$category.name", "Uncategorized"] }, count: 1 } },
            { $sort: { count: -1, name: 1 } },
          ],
        },
      },
    ]);

    const statusCounts = Object.fromEntries(ISSUE_STATUSES.map((status) => [status, 0]));
    for (const item of facets?.byStatus ?? []) {
      if (Object.hasOwn(statusCounts, item._id)) statusCounts[item._id] = item.count;
    }

    const priorityCounts = Object.fromEntries(ISSUE_PRIORITIES.map((priority) => [priority, 0]));
    for (const item of facets?.byPriority ?? []) {
      if (Object.hasOwn(priorityCounts, item._id)) priorityCounts[item._id] = item.count;
    }

    const recentQuery = issueModel.find(match).sort({ createdAt: -1 }).limit(5)
      .populate("reportedBy", "name email")
      .populate("assignedTo", "name email")
      .populate("category", "name slug color icon");

    const [recentIssues, activeMaintenanceStaff] = await Promise.all([
      recentQuery,
      user.role === "admin"
        ? userModel.countDocuments({ role: "maintenance", isActive: true })
        : Promise.resolve(undefined),
    ]);

    const totalIssues = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
    const dashboard = {
      role: user.role,
      totals: { issues: totalIssues },
      statusCounts,
      recentIssues,
    };

    if (user.role === "admin") {
      dashboard.priorityCounts = priorityCounts;
      dashboard.categoryBreakdown = facets?.byCategory ?? [];
      dashboard.maintenance = {
        activeStaff: activeMaintenanceStaff,
        openIssues: statusCounts.assigned + statusCounts.in_progress,
      };
    } else if (user.role === "student") {
      dashboard.priorityCounts = priorityCounts;
    } else {
      dashboard.workload = {
        assigned: statusCounts.assigned,
        inProgress: statusCounts.in_progress,
        resolved: statusCounts.resolved,
        rejected: statusCounts.rejected,
        open: statusCounts.assigned + statusCounts.in_progress,
      };
    }

    return dashboard;
  };

  return Object.freeze({ getSummary });
};

const dashboardService = createDashboardService();
export default dashboardService;
