import test from "node:test";
import assert from "node:assert/strict";
import {
  createIssueSchema, updateIssueSchema, updateIssueStatusSchema, assignIssueSchema, issueParamsSchema, issueQuerySchema,
} from "../src/validators/issueValidator.js";

const valid = { title: "Broken water pipe", description: "There is a leaking water pipe beside the main lecture hall.", category: "65f000000000000000000099", location: "Main lecture hall", priority: "high" };
test("create issue accepts valid input and rejects privileged server fields", () => {
  assert.equal(createIssueSchema.safeParse(valid).success, true);
  assert.equal(createIssueSchema.safeParse({ ...valid, status: "resolved" }).success, false);
  assert.equal(createIssueSchema.safeParse({ ...valid, reportedBy: "65f000000000000000000001" }).success, false);
});
test("create issue enforces meaningful title and description lengths", () => {
  assert.equal(createIssueSchema.safeParse({ ...valid, title: "Bad" }).success, false);
  assert.equal(createIssueSchema.safeParse({ ...valid, description: "Leak" }).success, false);
});
test("update issue requires at least one permitted field", () => {
  assert.equal(updateIssueSchema.safeParse({}).success, false);
  assert.equal(updateIssueSchema.safeParse({ title: "Updated water pipe report" }).success, true);
  assert.equal(updateIssueSchema.safeParse({ assignedTo: "65f000000000000000000001" }).success, false);
});
test("status updates accept known states and require terminal workflow explanations", () => {
  assert.equal(updateIssueStatusSchema.safeParse({ status: "in_progress" }).success, true);
  assert.equal(updateIssueStatusSchema.safeParse({ status: "resolved", note: "Repaired and tested the water pipe." }).success, true);
  assert.equal(updateIssueStatusSchema.safeParse({ status: "rejected", note: "Not a university maintenance issue." }).success, true);
  assert.equal(updateIssueStatusSchema.safeParse({ status: "resolved", note: "short" }).success, false);
  assert.equal(updateIssueStatusSchema.safeParse({ status: "rejected" }).success, false);
  assert.equal(updateIssueStatusSchema.safeParse({ status: "closed" }).success, false);
  assert.equal(updateIssueStatusSchema.safeParse({ status: "resolved", note: "x".repeat(1001) }).success, false);
});
test("assignment validates assignee ID and optional bounded note", () => {
  assert.equal(assignIssueSchema.safeParse({ assignedTo: "65f000000000000000000001" }).success, true);
  assert.equal(assignIssueSchema.safeParse({ assignedTo: "65f000000000000000000001", note: "Inspect urgently" }).success, true);
  assert.equal(assignIssueSchema.safeParse({ assignedTo: "not-an-id" }).success, false);
  assert.equal(assignIssueSchema.safeParse({ assignedTo: "65f000000000000000000001", note: "x".repeat(501) }).success, false);
});
test("list query applies safe defaults and rejects excessive page sizes", () => {
  const result = issueQuerySchema.safeParse({});
  assert.equal(result.success, true);
  assert.equal(result.data.page, 1);
  assert.equal(result.data.limit, 10);
  assert.equal(result.data.sort, "newest");
  assert.equal(issueQuerySchema.safeParse({ limit: "1000" }).success, false);
});
test("route params require a valid MongoDB ObjectId", () => {
  assert.equal(issueParamsSchema.safeParse({ id: "65f000000000000000000001" }).success, true);
  assert.equal(issueParamsSchema.safeParse({ id: "abc" }).success, false);
});
