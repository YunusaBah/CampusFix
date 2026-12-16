import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { createAuthenticate } from "../src/middleware/authMiddleware.js";

const secret = "test-secret-that-is-long-enough-for-jwt-testing";
const makeRequest = (authorization) => ({ headers: authorization ? { authorization } : {} });

const invoke = async (middleware, req) => {
  let receivedError;
  let nextCalled = false;
  await middleware(req, {}, (error) => {
    receivedError = error;
    nextCalled = true;
  });
  return { receivedError, nextCalled };
};

test("authentication rejects missing bearer tokens", async () => {
  const middleware = createAuthenticate({ secret, userModel: {} });
  const result = await invoke(middleware, makeRequest());
  assert.equal(result.receivedError.statusCode, 401);
});

test("authentication attaches the current active user for a valid token", async () => {
  const user = { id: "65f000000000000000000001", role: "student", isActive: true };
  const token = jwt.sign({ sub: user.id }, secret, {
    algorithm: "HS256", issuer: "campusfix-api", audience: "campusfix-client", expiresIn: "1h",
  });
  const middleware = createAuthenticate({
    secret,
    userModel: { findById: async (id) => id === user.id ? user : null },
  });
  const req = makeRequest(`Bearer ${token}`);
  const result = await invoke(middleware, req);

  assert.equal(result.receivedError, undefined);
  assert.equal(result.nextCalled, true);
  assert.equal(req.user, user);
});

test("authentication rejects expired and tampered tokens", async () => {
  const expiredToken = jwt.sign({ sub: "65f000000000000000000001" }, secret, {
    algorithm: "HS256", issuer: "campusfix-api", audience: "campusfix-client", expiresIn: -1,
  });
  const middleware = createAuthenticate({ secret, userModel: { findById: async () => null } });
  const expired = await invoke(middleware, makeRequest(`Bearer ${expiredToken}`));
  assert.equal(expired.receivedError.statusCode, 401);

  const tampered = await invoke(middleware, makeRequest("Bearer not-a-valid-token"));
  assert.equal(tampered.receivedError.statusCode, 401);
});

test("authentication rejects missing or deactivated database users", async () => {
  const token = jwt.sign({ sub: "65f000000000000000000001" }, secret, {
    algorithm: "HS256", issuer: "campusfix-api", audience: "campusfix-client", expiresIn: "1h",
  });
  const middleware = createAuthenticate({
    secret,
    userModel: { findById: async () => ({ isActive: false }) },
  });
  const result = await invoke(middleware, makeRequest(`Bearer ${token}`));
  assert.equal(result.receivedError.statusCode, 401);
});
