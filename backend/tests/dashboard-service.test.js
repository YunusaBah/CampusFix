import test from "node:test";
import assert from "node:assert/strict";
import { createDashboardService } from "../src/services/dashboardService.js";
import AppError from "../src/utils/AppError.js";

const student = { _id: "65f000000000000000000001", role: "student" };
const admin = { _id: "65f000000000000000000002", role: "admin" };
const staff = { _id: "65f000000000000000000003", role: "maintenance" };

const facets = {
  byStatus: [{ _id: "pending", count: 2 }, { _id: "assigned", count: 1 }, { _id: "resolved", count: 3 }],
  byPriority: [{ _id: "high", count: 2 }, { _id: "medium", count: 4 }],
  byCategory: [{ categoryId: "65f000000000000000000020", name: "Electrical", count: 2 }],
};

const makeRecentQuery = (items = []) => ({
  sort() { return this; },
  limit() { return this; },
  populate() { return this; },
  then(resolve, reject) { return Promise.resolve(items).then(resolve, reject); },
});

test("student dashboard scopes every issue query to the authenticated reporter", async () => {
  let pipeline;
  let recentFilter;
  const service = createDashboardService({
    issueModel: {
      aggregate: async (value) => { pipeline = value; return [facets]; },
      find: (filter) => { recentFilter = filter; return makeRecentQuery([{ _id: "issue-1" }]); },
    },
  });
  const result = await service.getSummary(student);

  assert.equal(String(pipeline[0].$match.reportedBy), student._id);
  assert.equal(recentFilter.reportedBy, student._id);
  assert.equal(result.role, "student");
  assert.equal(result.totals.issues, 6);
  assert.equal(result.statusCounts.pending, 2);
  assert.equal(result.statusCounts.rejected, 0);
  assert.equal(result.priorityCounts.urgent, 0);
  assert.equal(result.recentIssues.length, 1);
});

test("administrator dashboard includes global summaries and active maintenance count", async () => {
  let issueFilter;
  let staffFilter;
  const service = createDashboardService({
    issueModel: {
      aggregate: async () => [facets],
      find: (filter) => { issueFilter = filter; return makeRecentQuery([]); },
    },
    userModel: {
      countDocuments: async (filter) => { staffFilter = filter; return 4; },
    },
    categoryModel: { collection: { name: "categories" } },
  });
  const result = await service.getSummary(admin);

  assert.deepEqual(issueFilter, {});
  assert.deepEqual(staffFilter, { role: "maintenance", isActive: true });
  assert.equal(result.maintenance.activeStaff, 4);
  assert.equal(result.maintenance.openIssues, 1);
  assert.equal(result.categoryBreakdown[0].name, "Electrical");
  assert.equal(result.priorityCounts.high, 2);
});

test("maintenance dashboard only includes issues currently assigned to that staff member", async () => {
  let aggregateFilter;
  let recentFilter;
  const service = createDashboardService({
    issueModel: {
      aggregate: async (pipeline) => { aggregateFilter = pipeline[0].$match; return [facets]; },
      find: (filter) => { recentFilter = filter; return makeRecentQuery([]); },
    },
  });
  const result = await service.getSummary(staff);

  assert.equal(String(aggregateFilter.assignedTo), staff._id);
  assert.equal(recentFilter.assignedTo, staff._id);
  assert.equal(result.workload.assigned, 1);
  assert.equal(result.workload.inProgress, 0);
  assert.equal(result.workload.open, 1);
});

test("dashboard initializes every status and priority to zero for an empty account", async () => {
  const service = createDashboardService({
    issueModel: {
      aggregate: async () => [{ byStatus: [], byPriority: [], byCategory: [] }],
      find: () => makeRecentQuery([]),
    },
  });
  const result = await service.getSummary(student);
  assert.equal(result.totals.issues, 0);
  assert.equal(result.statusCounts.pending, 0);
  assert.equal(result.statusCounts.resolved, 0);
  assert.equal(result.priorityCounts.urgent, 0);
  assert.deepEqual(result.recentIssues, []);
});

test("dashboard rejects unsupported or missing account roles", async () => {
  const service = createDashboardService({ issueModel: {} });
  await assert.rejects(() => service.getSummary(null), (error) =>
    error instanceof AppError && error.statusCode === 403);
  await assert.rejects(() => service.getSummary({ role: "visitor" }), (error) =>
    error instanceof AppError && error.code === "FORBIDDEN");
});
