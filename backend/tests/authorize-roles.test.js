import test from "node:test";
import assert from "node:assert/strict";
import authorizeRoles from "../src/middleware/authorizeRoles.js";

const invoke = (middleware, user) => {
  const req = user === undefined ? {} : { user };
  let receivedError;
  let nextCalled = false;

  middleware(req, {}, (error) => {
    receivedError = error;
    nextCalled = true;
  });

  return { req, receivedError, nextCalled };
};

test("role authorization rejects requests without an authenticated user", () => {
  const result = invoke(authorizeRoles("admin"), undefined);

  assert.equal(result.nextCalled, true);
  assert.equal(result.receivedError.statusCode, 401);
  assert.equal(result.receivedError.code, "AUTHENTICATION_REQUIRED");
});

test("role authorization allows an administrator on administrator routes", () => {
  const result = invoke(authorizeRoles("admin"), { role: "admin" });

  assert.equal(result.receivedError, undefined);
  assert.equal(result.nextCalled, true);
});

test("role authorization rejects students from administrator routes", () => {
  const result = invoke(authorizeRoles("admin"), { role: "student" });

  assert.equal(result.nextCalled, true);
  assert.equal(result.receivedError.statusCode, 403);
  assert.equal(result.receivedError.code, "FORBIDDEN");
});

test("role authorization allows maintenance staff on maintenance routes", () => {
  const result = invoke(authorizeRoles("maintenance"), { role: "maintenance" });

  assert.equal(result.receivedError, undefined);
  assert.equal(result.nextCalled, true);
});

test("role authorization supports routes shared by multiple roles", () => {
  const result = invoke(authorizeRoles("admin", "maintenance"), { role: "maintenance" });

  assert.equal(result.receivedError, undefined);
  assert.equal(result.nextCalled, true);
});

test("role authorization rejects invalid role configuration", () => {
  assert.throws(() => authorizeRoles(), TypeError);
  assert.throws(() => authorizeRoles("superuser"), TypeError);
});
