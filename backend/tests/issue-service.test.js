import test from "node:test";
import assert from "node:assert/strict";
import { createIssueService } from "../src/services/issueService.js";
import AppError from "../src/utils/AppError.js";

const reporter = { _id: "65f000000000000000000001", role: "student" };
const admin = { _id: "65f000000000000000000002", role: "admin" };
const staff = { _id: "65f000000000000000000003", role: "maintenance" };
const issueId = "65f000000000000000000010";
const categoryId = "65f000000000000000000020";
const activeCategoryModel = { findOne: async () => ({ _id: categoryId, isActive: true }) };

const makeIssue = (overrides = {}) => ({
  _id: issueId,
  title: "Broken water pipe",
  description: "There is a leaking water pipe beside the main lecture hall.",
  status: "pending",
  reportedBy: reporter._id,
  assignedTo: null,
  statusHistory: [],
  assignmentHistory: [],
  save: async function () { return this; },
  deleteOne: async () => undefined,
  ...overrides,
});

const populatedQuery = (value) => ({
  populate() { return this; },
  then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
});

test("create always assigns the authenticated reporter and pending status", async () => {
  let payload;
  const issue = makeIssue();
  const service = createIssueService({
    categoryModel: activeCategoryModel,
    issueModel: { create: async (data) => { payload = data; return issue; } },
  });
  await service.create({ title: issue.title, category: categoryId }, reporter);
  assert.equal(payload.reportedBy, reporter._id);
  assert.equal(payload.status, "pending");
  assert.equal(payload.statusHistory[0].status, "pending");
});

test("student cannot read another student's issue", async () => {
  const service = createIssueService({
    issueModel: { findById: () => populatedQuery(makeIssue({ reportedBy: "65f000000000000000000099" })) },
  });
  await assert.rejects(
    () => service.getById(issueId, reporter),
    (error) => error instanceof AppError && error.statusCode === 403
  );
});

test("student may edit own pending issue but not a reviewed issue", async () => {
  const service = createIssueService({ issueModel: { findById: async () => makeIssue() } });
  const updated = await service.update(issueId, { title: "Updated water pipe report" }, reporter);
  assert.equal(updated.title, "Updated water pipe report");

  const lockedService = createIssueService({
    issueModel: { findById: async () => makeIssue({ status: "under_review" }) },
  });
  await assert.rejects(
    () => lockedService.update(issueId, { title: "Updated water pipe report" }, reporter),
    (error) => error instanceof AppError && error.statusCode === 403
  );
});

test("assignment requires an active maintenance account and records the administrator", async () => {
  const issue = makeIssue();
  let staffQuery;
  const service = createIssueService({
    issueModel: { findById: async () => issue },
    userModel: { findOne: async (query) => { staffQuery = query; return { _id: staff._id }; } },
  });
  const assigned = await service.assign(issueId, staff._id, admin);
  assert.equal(String(assigned.assignedTo), staff._id);
  assert.equal(assigned.status, "assigned");
  assert.equal(staffQuery.role, "maintenance");
  assert.equal(staffQuery.isActive, true);
  assert.equal(assigned.statusHistory.at(-1).changedBy, admin._id);
});

test("status transitions reject invalid workflow jumps", async () => {
  const service = createIssueService({ issueModel: { findById: async () => makeIssue() } });
  await assert.rejects(
    () => service.updateStatus(issueId, { status: "resolved" }, admin),
    (error) => error instanceof AppError && error.code === "INVALID_STATUS_TRANSITION"
  );
});

test("only assigned maintenance staff can update assigned work", async () => {
  const issue = makeIssue({ status: "assigned", assignedTo: staff._id });
  const service = createIssueService({ issueModel: { findById: async () => issue } });
  const updated = await service.updateStatus(issueId, { status: "in_progress", note: "Started work" }, staff);
  assert.equal(updated.status, "in_progress");
  assert.equal(updated.statusHistory.at(-1).changedBy, staff._id);
});

test("maintenance staff cannot update an issue assigned to someone else", async () => {
  const issue = makeIssue({ status: "assigned", assignedTo: "65f000000000000000000099" });
  const service = createIssueService({ issueModel: { findById: async () => issue } });
  await assert.rejects(
    () => service.updateStatus(issueId, { status: "in_progress" }, staff),
    (error) => error instanceof AppError && error.statusCode === 403
  );
});

test("only administrators or owners of pending issues can delete", async () => {
  let deleted = false;
  const service = createIssueService({
    issueModel: { findById: async () => makeIssue({ deleteOne: async () => { deleted = true; } }) },
  });
  await service.remove(issueId, reporter);
  assert.equal(deleted, true);
});

test("non-owner cannot delete an issue", async () => {
  const service = createIssueService({
    issueModel: { findById: async () => makeIssue({ reportedBy: "65f000000000000000000099" }) },
  });
  await assert.rejects(
    () => service.remove(issueId, reporter),
    (error) => error instanceof AppError && error.statusCode === 403
  );
});

test("administrator can return assigned work to review and release its assignee", async () => {
  const issue = makeIssue({ status: "assigned", assignedTo: staff._id });
  const service = createIssueService({ issueModel: { findById: async () => issue } });
  const updated = await service.updateStatus(issueId, { status: "under_review", note: "Needs reassessment" }, admin);
  assert.equal(updated.status, "under_review");
  assert.equal(updated.assignedTo, null);
});

test("administrator cannot mark an issue assigned without using the assignment workflow", async () => {
  const issue = makeIssue({ status: "under_review" });
  const service = createIssueService({ issueModel: { findById: async () => issue } });
  await assert.rejects(
    () => service.updateStatus(issueId, { status: "assigned" }, admin),
    (error) => error instanceof AppError && error.code === "INVALID_STATUS_TRANSITION"
  );
});

test("issue operations reject malformed issue IDs before database access", async () => {
  const service = createIssueService({ issueModel: {}, userModel: {} });
  const operations = [
    () => service.getById("invalid", reporter),
    () => service.update("invalid", { title: "Updated title" }, reporter),
    () => service.remove("invalid", reporter),
    () => service.assign("invalid", staff._id, admin),
    () => service.updateStatus("invalid", { status: "rejected" }, admin),
  ];
  for (const operation of operations) {
    await assert.rejects(operation, (error) =>
      error instanceof AppError && error.statusCode === 400 && error.code === "INVALID_IDENTIFIER"
    );
  }
});

test("assignment rejects malformed maintenance account IDs before querying", async () => {
  const service = createIssueService({ issueModel: {}, userModel: {} });
  await assert.rejects(
    () => service.assign(issueId, "invalid", admin),
    (error) => error instanceof AppError && error.statusCode === 400 && error.code === "INVALID_IDENTIFIER"
  );
});
