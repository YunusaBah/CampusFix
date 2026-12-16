import test from "node:test";
import assert from "node:assert/strict";
import { createCommentService } from "../src/services/commentService.js";
import AppError from "../src/utils/AppError.js";

const ids = {
  issue: "65f000000000000000000010",
  student: "65f000000000000000000011",
  otherStudent: "65f000000000000000000012",
  staff: "65f000000000000000000013",
  admin: "65f000000000000000000014",
  comment: "65f000000000000000000015",
};
const student = { _id: ids.student, role: "student" };
const issue = { _id: ids.issue, reportedBy: ids.student, assignedTo: ids.staff };
const makeComment = (overrides = {}) => ({
  _id: ids.comment, author: ids.student, body: "Initial comment",
  save: async function () { return this; },
  deleteOne: async function () { this.deleted = true; },
  ...overrides,
});

test("student can list comments on their own issue with pagination", async () => {
  let findQuery;
  const comments = [makeComment()];
  const query = {
    sort(value) { findQuery = { ...findQuery, sort: value }; return this; },
    skip(value) { findQuery = { ...findQuery, skip: value }; return this; },
    limit(value) { findQuery = { ...findQuery, limit: value }; return this; },
    populate() { return this; },
    then(resolve, reject) { return Promise.resolve(comments).then(resolve, reject); },
  };
  const service = createCommentService({
    issueModel: { findById: async () => issue },
    commentModel: { find: () => query, countDocuments: async () => 1 },
  });
  const result = await service.listByIssue(ids.issue, student, { page: 1, limit: 20, sort: "oldest" });
  assert.equal(result.comments.length, 1);
  assert.equal(result.pagination.total, 1);
  assert.deepEqual(findQuery, { sort: { createdAt: 1, _id: 1 }, skip: 0, limit: 20 });
});

test("student can create a comment on their own issue with server-owned references", async () => {
  let payload;
  const service = createCommentService({
    issueModel: { findById: async () => issue },
    commentModel: { create: async (value) => { payload = value; return value; } },
  });
  await service.create(ids.issue, { body: "I have added more details." }, student);
  assert.equal(payload.issue, issue._id);
  assert.equal(payload.author, student._id);
  assert.equal(payload.body, "I have added more details.");
});

test("assigned maintenance staff and administrators can access issue comments", async () => {
  const service = createCommentService({
    issueModel: { findById: async () => issue },
    commentModel: { create: async (value) => value },
  });
  assert.equal((await service.create(ids.issue, { body: "Inspection started." }, { _id: ids.staff, role: "maintenance" })).author, ids.staff);
  assert.equal((await service.create(ids.issue, { body: "I am reviewing this report." }, { _id: ids.admin, role: "admin" })).author, ids.admin);
});

test("students cannot access another student's issue comments", async () => {
  const service = createCommentService({
    issueModel: { findById: async () => ({ ...issue, reportedBy: ids.otherStudent }) },
  });
  await assert.rejects(
    () => service.create(ids.issue, { body: "Unauthorized comment" }, student),
    (error) => error instanceof AppError && error.statusCode === 403 && error.code === "FORBIDDEN",
  );
});

test("maintenance staff cannot access issues assigned to someone else", async () => {
  const service = createCommentService({
    issueModel: { findById: async () => ({ ...issue, assignedTo: ids.otherStudent }) },
  });
  await assert.rejects(
    () => service.create(ids.issue, { body: "Unauthorized comment" }, { _id: ids.staff, role: "maintenance" }),
    (error) => error instanceof AppError && error.code === "FORBIDDEN",
  );
});

test("comment author can edit their comment", async () => {
  const comment = makeComment();
  const service = createCommentService({ commentModel: { findById: async () => comment } });
  const result = await service.update(ids.comment, { body: "Edited comment text" }, student);
  assert.equal(result.body, "Edited comment text");
});

test("another user cannot edit or delete a comment", async () => {
  const comment = makeComment();
  const service = createCommentService({ commentModel: { findById: async () => comment } });
  const other = { _id: ids.otherStudent, role: "student" };
  await assert.rejects(
    () => service.update(ids.comment, { body: "Trying to edit another user's comment" }, other),
    (error) => error instanceof AppError && error.code === "FORBIDDEN",
  );
  await assert.rejects(
    () => service.remove(ids.comment, other),
    (error) => error instanceof AppError && error.code === "FORBIDDEN",
  );
});

test("administrator can edit or delete another user's comment", async () => {
  const comment = makeComment();
  const service = createCommentService({ commentModel: { findById: async () => comment } });
  assert.equal((await service.update(ids.comment, { body: "Admin moderation update" }, { _id: ids.admin, role: "admin" })).body, "Admin moderation update");
  await service.remove(ids.comment, { _id: ids.admin, role: "admin" });
  assert.equal(comment.deleted, true);
});

test("comment service rejects malformed and missing resource identifiers", async () => {
  const service = createCommentService({
    issueModel: { findById: async () => null },
    commentModel: { findById: async () => null },
  });
  await assert.rejects(() => service.listByIssue("bad", student, { page: 1, limit: 20, sort: "oldest" }), (error) => error.code === "INVALID_IDENTIFIER");
  await assert.rejects(() => service.listByIssue(ids.issue, student, { page: 1, limit: 20, sort: "oldest" }), (error) => error.code === "ISSUE_NOT_FOUND");
  await assert.rejects(() => service.update("bad", { body: "Valid updated comment" }, student), (error) => error.code === "INVALID_IDENTIFIER");
  await assert.rejects(() => service.remove(ids.comment, student), (error) => error.code === "COMMENT_NOT_FOUND");
});
