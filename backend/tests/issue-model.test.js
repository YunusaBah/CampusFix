import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Issue, { ISSUE_PRIORITIES, ISSUE_STATUSES } from "../src/models/Issue.js";

const validIssue = () => ({ title: "Broken water pipe", description: "There is a leaking water pipe beside the main lecture hall.", category: new mongoose.Types.ObjectId(), location: "Main lecture hall", reportedBy: new mongoose.Types.ObjectId() });
test("issue model exposes the expected status and priority choices", () => {
  assert.deepEqual(ISSUE_PRIORITIES, ["low", "medium", "high", "urgent"]);
  assert.deepEqual(ISSUE_STATUSES, ["pending", "under_review", "assigned", "in_progress", "resolved", "rejected"]);
});
test("valid issue documents default to pending and medium priority", async () => {
  const issue = new Issue(validIssue());
  await issue.validate();
  assert.equal(issue.status, "pending");
  assert.equal(issue.priority, "medium");
  assert.equal(issue.assignedTo, null);
  assert.equal(issue.assignmentHistory.length, 0);
  assert.equal(issue.resolution, null);
  assert.equal(issue.rejection, null);
  assert.equal(issue.statusHistory.length, 0);
});
test("issue requires a reporter, title, description, category and location", async () => {
  const issue = new Issue({});
  await assert.rejects(issue.validate(), (error) => {
    for (const field of ["reportedBy", "title", "description", "category", "location"]) assert.ok(error.errors[field]);
    return true;
  });
});
test("issue rejects invalid priority and status values", async () => {
  const issue = new Issue({ ...validIssue(), priority: "critical", status: "closed" });
  await assert.rejects(issue.validate(), (error) => { assert.ok(error.errors.priority); assert.ok(error.errors.status); return true; });
});
test("issue indexes cover reporter, assignee, status and category lookups", () => {
  const indexedFields = Issue.schema.indexes().map(([keys]) => Object.keys(keys).join(","));
  assert.ok(indexedFields.includes("reportedBy,createdAt"));
  assert.ok(indexedFields.includes("assignedTo,status,createdAt"));
  assert.ok(indexedFields.includes("status,priority,createdAt"));
  assert.ok(indexedFields.includes("category,createdAt"));
});
test("status history records who changed the status and when", async () => {
  const changedBy = new mongoose.Types.ObjectId();
  const issue = new Issue({ ...validIssue(), statusHistory: [{ status: "pending", changedBy, note: "Submitted" }] });
  await issue.validate();
  assert.equal(String(issue.statusHistory[0].changedBy), String(changedBy));
  assert.ok(issue.statusHistory[0].changedAt instanceof Date);
});
test("assignment history validates the assigning actor and records timestamps", async () => {
  const assignedTo = new mongoose.Types.ObjectId();
  const assignedBy = new mongoose.Types.ObjectId();
  const issue = new Issue({ ...validIssue(), assignmentHistory: [{ assignedTo, assignedBy, note: "Please inspect" }] });
  await issue.validate();
  assert.equal(String(issue.assignmentHistory[0].assignedTo), String(assignedTo));
  assert.equal(String(issue.assignmentHistory[0].assignedBy), String(assignedBy));
  assert.ok(issue.assignmentHistory[0].assignedAt instanceof Date);
});
test("resolution and rejection audit records validate", async () => {
  const resolvedBy = new mongoose.Types.ObjectId();
  const rejectedBy = new mongoose.Types.ObjectId();
  const issue = new Issue({
    ...validIssue(),
    resolution: { summary: "Damaged pipe replaced and tested.", resolvedBy },
    rejection: { reason: "This matter is outside campus maintenance scope.", rejectedBy },
  });
  await issue.validate();
  assert.equal(String(issue.resolution.resolvedBy), String(resolvedBy));
  assert.equal(String(issue.rejection.rejectedBy), String(rejectedBy));
  assert.ok(issue.resolution.resolvedAt instanceof Date);
  assert.ok(issue.rejection.rejectedAt instanceof Date);
});
test("ticket number is generated and immutable", async () => {
  const issue = new Issue(validIssue());
  await issue.validate();
  assert.match(issue.ticketNumber, /^CF-\d{4}-[A-F0-9]{12}$/);
  assert.equal(Issue.schema.path("ticketNumber").options.immutable, true);
});
test("ticket number has a unique database index", () => {
  const ticketIndex = Issue.schema.indexes().find(([keys]) => keys.ticketNumber === 1);
  assert.ok(ticketIndex);
  assert.equal(ticketIndex[1].unique, true);
});
