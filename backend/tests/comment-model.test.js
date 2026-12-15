import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Comment from "../src/models/Comment.js";

test("comment requires an issue, author and meaningful body", async () => {
  const comment = new Comment({});
  await assert.rejects(comment.validate(), (error) => {
    assert.ok(error.errors.issue);
    assert.ok(error.errors.author);
    assert.ok(error.errors.body);
    return true;
  });
});

test("comment trims text and validates body length", async () => {
  const comment = new Comment({
    issue: new mongoose.Types.ObjectId(),
    author: new mongoose.Types.ObjectId(),
    body: "  The maintenance team has been notified.  ",
  });
  await comment.validate();
  assert.equal(comment.body, "The maintenance team has been notified.");
  assert.ok(comment.createdAt instanceof Date);
  assert.ok(comment.updatedAt instanceof Date);
});

test("comment issue and author references are immutable", () => {
  assert.equal(Comment.schema.path("issue").options.immutable, true);
  assert.equal(Comment.schema.path("author").options.immutable, true);
});

test("comment indexes support issue timelines and author history", () => {
  const indexes = Comment.schema.indexes().map(([keys]) => Object.keys(keys).join(","));
  assert.ok(indexes.includes("issue,createdAt"));
  assert.ok(indexes.includes("author,createdAt"));
});
