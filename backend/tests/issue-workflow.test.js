import test from "node:test";
import assert from "node:assert/strict";
import { createIssueService } from "../src/services/issueService.js";
import AppError from "../src/utils/AppError.js";

const admin = { _id: "65f000000000000000000002", role: "admin" };
const staff = { _id: "65f000000000000000000003", role: "maintenance" };
const issueId = "65f000000000000000000010";
const makeIssue = (overrides = {}) => ({
  _id: issueId, status: "in_progress", assignedTo: staff._id,
  assignmentHistory: [], statusHistory: [], resolution: null, rejection: null,
  save: async function () { return this; }, ...overrides,
});

test("resolution stores summary, actor and timestamp", async () => {
  const issue = makeIssue();
  const service = createIssueService({ issueModel: { findById: async () => issue } });
  await service.updateStatus(issueId, { status: "resolved", note: "Replaced the damaged pipe and tested the water flow." }, staff);
  assert.equal(issue.status, "resolved");
  assert.equal(issue.resolution.summary, "Replaced the damaged pipe and tested the water flow.");
  assert.equal(String(issue.resolution.resolvedBy), staff._id);
  assert.ok(issue.resolution.resolvedAt instanceof Date);
});

test("rejection stores a reason, actor and timestamp", async () => {
  const issue = makeIssue({ status: "pending", assignedTo: null });
  const service = createIssueService({ issueModel: { findById: async () => issue } });
  await service.updateStatus(issueId, { status: "rejected", note: "This report is outside university maintenance responsibility." }, admin);
  assert.equal(issue.status, "rejected");
  assert.equal(issue.rejection.reason, "This report is outside university maintenance responsibility.");
  assert.equal(String(issue.rejection.rejectedBy), admin._id);
  assert.ok(issue.rejection.rejectedAt instanceof Date);
});

test("resolution and rejection require an explanatory note", async () => {
  const service = createIssueService({ issueModel: { findById: async () => makeIssue() } });
  await assert.rejects(
    () => service.updateStatus(issueId, { status: "resolved", note: "short" }, staff),
    (error) => error instanceof AppError && error.code === "WORKFLOW_NOTE_REQUIRED" && error.statusCode === 422
  );
  const rejectService = createIssueService({ issueModel: { findById: async () => makeIssue({ status: "pending", assignedTo: null }) } });
  await assert.rejects(
    () => rejectService.updateStatus(issueId, { status: "rejected", note: "" }, admin),
    (error) => error instanceof AppError && error.code === "WORKFLOW_NOTE_REQUIRED"
  );
});

test("resolved and rejected issues remain terminal", async () => {
  for (const status of ["resolved", "rejected"]) {
    const service = createIssueService({ issueModel: { findById: async () => makeIssue({ status }) } });
    await assert.rejects(
      () => service.updateStatus(issueId, { status: "in_progress", note: "Try to reopen" }, admin),
      (error) => error instanceof AppError && error.code === "INVALID_STATUS_TRANSITION"
    );
  }
});
