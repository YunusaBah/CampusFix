import test from "node:test";
import assert from "node:assert/strict";
import {
  createCommentSchema, updateCommentSchema, commentIssueParamsSchema,
  commentParamsSchema, commentQuerySchema,
} from "../src/validators/commentValidator.js";

test("comment create and update accept trimmed text within limits", () => {
  assert.equal(createCommentSchema.safeParse({ body: "  Maintenance has been informed. " }).success, true);
  assert.equal(updateCommentSchema.safeParse({ body: "Work is scheduled for tomorrow." }).success, true);
  assert.equal(createCommentSchema.safeParse({ body: " " }).success, false);
  assert.equal(createCommentSchema.safeParse({ body: "x".repeat(2001) }).success, false);
  assert.equal(createCommentSchema.safeParse({ body: "A valid comment", author: "65f000000000000000000001" }).success, false);
});

test("comment routes require valid MongoDB identifiers", () => {
  assert.equal(commentIssueParamsSchema.safeParse({ issueId: "65f000000000000000000001" }).success, true);
  assert.equal(commentIssueParamsSchema.safeParse({ issueId: "bad" }).success, false);
  assert.equal(commentParamsSchema.safeParse({ id: "65f000000000000000000001" }).success, true);
  assert.equal(commentParamsSchema.safeParse({ id: "bad" }).success, false);
});

test("comment query applies bounded pagination and chronological defaults", () => {
  const result = commentQuerySchema.safeParse({});
  assert.equal(result.success, true);
  assert.equal(result.data.page, 1);
  assert.equal(result.data.limit, 20);
  assert.equal(result.data.sort, "oldest");
  assert.equal(commentQuerySchema.safeParse({ limit: "101" }).success, false);
  assert.equal(commentQuerySchema.safeParse({ sort: "random" }).success, false);
});
