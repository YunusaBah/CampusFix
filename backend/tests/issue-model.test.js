import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Issue, { ISSUE_PRIORITIES, ISSUE_STATUSES } from "../src/models/Issue.js";

const validIssue = () => ({
  title: "Broken water pipe",
  description: "There is a leaking water pipe beside the main lecture hall.",
  category: new mongoose.Types.ObjectId(),
  location: "Main lecture hall",
  reportedBy: new mongoose.Types.ObjectId(),
});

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
  assert.equal(issue.statusHistory.length, 0);
});

test("issue requires a reporter, title, description, category and location", async () => {
  const issue = new Issue({});
  await assert.rejects(issue.validate(), (error) => {
    for (const field of ["reportedBy", "title", "description", "category", "location"]) {
      assert.ok(error.errors[field], `Expected ${field} validation error`);
    }
    return true;
  });
});

test("issue rejects invalid priority and status values", async () => {
  const issue = new Issue({ ...validIssue(), priority: "critical", status: "closed" });
  await assert.rejects(issue.validate(), (error) => {
    assert.ok(error.errors.priority);
    assert.ok(error.errors.status);
    return true;
  });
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
  const issue = new Issue({
    ...validIssue(),
    statusHistory: [{ status: "pending", changedBy, note: "Submitted" }],
  });
  await issue.validate();
  assert.equal(String(issue.statusHistory[0].changedBy), String(changedBy));
  assert.ok(issue.statusHistory[0].changedAt instanceof Date);
});

test("issue receives an immutable human-readable ticket number", async () => {
  const issue = new Issue(validIssue());
  await issue.validate();
  assert.match(issue.ticketNumber, /^CF-\d{4}-[A-F0-9]{12}$/);
  const original = issue.ticketNumber;
  issue.ticketNumber = "CF-2099-CHANGED";
  await issue.validate();
  assert.equal(issue.ticketNumber, original);
});

test("ticket number has a unique database index", () => {
  const ticketIndex = Issue.schema.indexes().find(([keys]) => keys.ticketNumber === 1);
  assert.ok(ticketIndex);
  assert.equal(ticketIndex[1].unique, true);
});
