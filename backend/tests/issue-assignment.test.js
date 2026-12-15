import test from "node:test";
import assert from "node:assert/strict";
import { createIssueService } from "../src/services/issueService.js";
import AppError from "../src/utils/AppError.js";

const admin = { _id: "65f000000000000000000002", role: "admin" };
const staffA = { _id: "65f000000000000000000003", role: "maintenance" };
const staffB = { _id: "65f000000000000000000004", role: "maintenance" };
const issueId = "65f000000000000000000010";
const makeIssue = (overrides = {}) => ({
  _id: issueId, status: "pending", assignedTo: null, assignmentHistory: [], statusHistory: [],
  save: async function () { return this; }, ...overrides,
});

test("assignment creates an auditable assignment record", async () => {
  const issue = makeIssue();
  const service = createIssueService({
    issueModel: { findById: async () => issue },
    userModel: { findOne: async () => ({ _id: staffA._id }) },
  });
  await service.assign(issueId, staffA._id, admin, "Electrical team to inspect");
  assert.equal(String(issue.assignedTo), staffA._id);
  assert.equal(issue.assignmentHistory.length, 1);
  assert.equal(String(issue.assignmentHistory[0].assignedBy), admin._id);
  assert.equal(issue.assignmentHistory[0].note, "Electrical team to inspect");
  assert.equal(issue.assignmentHistory[0].releasedAt, undefined);
});

test("reassignment closes the previous record and appends the new assignee", async () => {
  const previous = { assignedTo: staffA._id, assignedBy: admin._id, assignedAt: new Date("2026-12-01"), releasedAt: null };
  const issue = makeIssue({ status: "assigned", assignedTo: staffA._id, assignmentHistory: [previous] });
  const service = createIssueService({
    issueModel: { findById: async () => issue },
    userModel: { findOne: async () => ({ _id: staffB._id }) },
  });
  await service.assign(issueId, staffB._id, admin, "Reassigned due to workload");
  assert.ok(previous.releasedAt instanceof Date);
  assert.equal(String(previous.releasedBy), admin._id);
  assert.equal(issue.assignmentHistory.length, 2);
  assert.equal(String(issue.assignmentHistory[1].assignedTo), staffB._id);
  assert.equal(issue.status, "assigned");
});

test("duplicate assignment to the current staff member is rejected", async () => {
  const issue = makeIssue({ status: "assigned", assignedTo: staffA._id });
  const service = createIssueService({
    issueModel: { findById: async () => issue },
    userModel: { findOne: async () => ({ _id: staffA._id }) },
  });
  await assert.rejects(() => service.assign(issueId, staffA._id, admin), (error) =>
    error instanceof AppError && error.statusCode === 409 && error.code === "ALREADY_ASSIGNED");
});

test("returning assigned work to review closes the assignment audit record", async () => {
  const record = { assignedTo: staffA._id, assignedBy: admin._id, assignedAt: new Date(), releasedAt: null };
  const issue = makeIssue({ status: "assigned", assignedTo: staffA._id, assignmentHistory: [record] });
  const service = createIssueService({ issueModel: { findById: async () => issue } });
  await service.updateStatus(issueId, { status: "under_review", note: "Needs a different team" }, admin);
  assert.equal(issue.assignedTo, null);
  assert.ok(record.releasedAt instanceof Date);
  assert.equal(String(record.releasedBy), admin._id);
  assert.equal(record.releaseNote, "Needs a different team");
});

test("assignment workload includes active maintenance staff and their open work counts", async () => {
  const service = createIssueService({
    userModel: { find: () => ({ select: () => ({ sort: () => ({ lean: async () => [
      { _id: staffA._id, name: "A Staff" }, { _id: staffB._id, name: "B Staff" },
    ] }) }) }) },
    issueModel: { aggregate: async () => [{ _id: staffA._id, activeIssues: 3, assigned: 1, inProgress: 2 }] },
  });
  const workload = await service.assignmentWorkload();
  assert.equal(workload.length, 2);
  assert.equal(workload[0].activeIssues, 3);
  assert.equal(workload[0].inProgress, 2);
  assert.equal(workload[1].activeIssues, 0);
});
