import test from "node:test";
import assert from "node:assert/strict";
import { createIssueService } from "../src/services/issueService.js";
import { issueQuerySchema } from "../src/validators/issueValidator.js";

const student = { _id: "65f000000000000000000001", role: "student" };
const admin = { _id: "65f000000000000000000002", role: "admin" };
const staff = { _id: "65f000000000000000000003", role: "maintenance" };
const category = "65f000000000000000000020";

const makeQuery = (items, capture) => ({
  sort(value) { capture.sort = value; return this; },
  skip(value) { capture.skip = value; return this; },
  limit(value) { capture.limit = value; return this; },
  populate() { return this; },
  then(resolve, reject) { return Promise.resolve(items).then(resolve, reject); },
});

test("issue search includes ticket number, title, description and location as escaped literal matches", async () => {
  const capture = {};
  const service = createIssueService({
    issueModel: {
      find(query) { capture.query = query; return makeQuery([], capture); },
      countDocuments: async (query) => { capture.countQuery = query; return 0; },
    },
  });
  await service.list(admin, { page: 1, limit: 10, search: "CF+2026", sort: "newest" });
  assert.deepEqual(capture.query.$or, [
    { ticketNumber: { $regex: "CF\\+2026", $options: "i" } },
    { title: { $regex: "CF\\+2026", $options: "i" } },
    { description: { $regex: "CF\\+2026", $options: "i" } },
    { location: { $regex: "CF\\+2026", $options: "i" } },
  ]);
  assert.deepEqual(capture.countQuery, capture.query);
});

test("student search remains scoped to their own reports while applying filters", async () => {
  const capture = {};
  const service = createIssueService({
    issueModel: {
      find(query) { capture.query = query; return makeQuery([], capture); },
      countDocuments: async () => 12,
    },
  });
  const result = await service.list(student, {
    page: 2, limit: 5, status: "pending", priority: "high", category,
    dateFrom: "2026-11-01", dateTo: "2026-11-30",
  });
  assert.equal(String(capture.query.reportedBy), student._id);
  assert.equal(capture.query.status, "pending");
  assert.equal(capture.query.priority, "high");
  assert.equal(capture.query.category, category);
  assert.equal(capture.query.createdAt.$gte.toISOString(), "2026-11-01T00:00:00.000Z");
  assert.equal(capture.query.createdAt.$lt.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(result.pagination.totalPages, 3);
  assert.equal(result.pagination.hasPreviousPage, true);
  assert.equal(result.pagination.hasNextPage, true);
  assert.equal(result.pagination.previousPage, 1);
  assert.equal(result.pagination.nextPage, 3);
  assert.equal(capture.skip, 5);
  assert.equal(capture.limit, 5);
});

test("maintenance search is restricted to the authenticated assignee", async () => {
  const capture = {};
  const service = createIssueService({
    issueModel: {
      find(query) { capture.query = query; return makeQuery([], capture); },
      countDocuments: async () => 0,
    },
  });
  await service.list(staff, { page: 1, limit: 10 });
  assert.equal(String(capture.query.assignedTo), staff._id);
});

test("issue list uses deterministic sorting with a unique ID tie-breaker", async () => {
  const capture = {};
  const service = createIssueService({
    issueModel: {
      find() { return makeQuery([], capture); },
      countDocuments: async () => 1,
    },
  });
  await service.list(admin, { page: 1, limit: 10, sortBy: "priority", sortOrder: "asc" });
  assert.deepEqual(capture.sort, { priority: 1, _id: 1 });
});

test("legacy newest and oldest sort values remain compatible", async () => {
  for (const [sort, direction] of [["newest", -1], ["oldest", 1]]) {
    const capture = {};
    const service = createIssueService({
      issueModel: {
        find() { return makeQuery([], capture); },
        countDocuments: async () => 0,
      },
    });
    await service.list(admin, { page: 1, limit: 10, sort });
    assert.deepEqual(capture.sort, { createdAt: direction, _id: direction });
  }
});

test("pagination returns complete navigation metadata for empty and final pages", async () => {
  const service = createIssueService({
    issueModel: { find() { return makeQuery([], {}); }, countDocuments: async () => 10 },
  });
  const last = await service.list(admin, { page: 2, limit: 5 });
  assert.equal(last.pagination.hasNextPage, false);
  assert.equal(last.pagination.nextPage, null);
  assert.equal(last.pagination.previousPage, 1);

  const emptyService = createIssueService({
    issueModel: { find() { return makeQuery([], {}); }, countDocuments: async () => 0 },
  });
  const empty = await emptyService.list(admin, { page: 1, limit: 10 });
  assert.equal(empty.pagination.totalPages, 0);
  assert.equal(empty.pagination.hasNextPage, false);
  assert.equal(empty.pagination.hasPreviousPage, false);
  assert.equal(empty.pagination.nextPage, null);
  assert.equal(empty.pagination.previousPage, null);
});

test("query validation accepts valid date filters and explicit sorting", () => {
  const result = issueQuerySchema.safeParse({
    dateFrom: "2026-11-01", dateTo: "2026-11-30",
    sortBy: "updatedAt", sortOrder: "asc", page: "3", limit: "25",
  });
  assert.equal(result.success, true);
  assert.equal(result.data.page, 3);
  assert.equal(result.data.sortBy, "updatedAt");
  assert.equal(result.data.sortOrder, "asc");
});

test("query validation rejects invalid calendar dates and reversed date ranges", () => {
  assert.equal(issueQuerySchema.safeParse({ dateFrom: "2026-02-30" }).success, false);
  assert.equal(issueQuerySchema.safeParse({ dateFrom: "01-11-2026" }).success, false);
  assert.equal(issueQuerySchema.safeParse({ dateFrom: "2026-11-30", dateTo: "2026-11-01" }).success, false);
});

test("query validation rejects unsafe pagination and unknown sort fields", () => {
  assert.equal(issueQuerySchema.safeParse({ page: "1000001" }).success, false);
  assert.equal(issueQuerySchema.safeParse({ limit: "101" }).success, false);
  assert.equal(issueQuerySchema.safeParse({ sortBy: "password" }).success, false);
  assert.equal(issueQuerySchema.safeParse({ unexpected: "true" }).success, false);
});
