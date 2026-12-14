import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { createAuthService } from "../src/services/authService.js";
import AppError from "../src/utils/AppError.js";

const secret = "test-secret-that-is-long-enough-for-jwt-testing";

const makeUser = (overrides = {}) => ({
  id: "65f000000000000000000001",
  _id: "65f000000000000000000001",
  isActive: true,
  comparePassword: async (candidate) => candidate === "StrongPass123",
  toJSON: () => ({ id: "65f000000000000000000001", email: "student@utg.edu.gm", role: "student" }),
  ...overrides,
});

test("registration creates a student account and returns a verifiable access token", async () => {
  let created;
  const user = makeUser();
  const service = createAuthService({
    secret,
    userModel: {
      findOne: async () => null,
      create: async (data) => { created = data; return user; },
    },
  });

  const result = await service.register({
    name: "Campus Student",
    email: "student@utg.edu.gm",
    password: "StrongPass123",
  });

  assert.equal(created.role, "student");
  assert.equal(result.user.role, "student");
  assert.equal(jwt.verify(result.accessToken, secret).sub, user.id);
});

test("registration rejects an already registered email", async () => {
  const service = createAuthService({
    secret,
    userModel: { findOne: async () => makeUser() },
  });

  await assert.rejects(
    () => service.register({ name: "Campus Student", email: "student@utg.edu.gm", password: "StrongPass123" }),
    (error) => error instanceof AppError && error.statusCode === 409
  );
});

test("login explicitly selects password and returns an access token", async () => {
  let selected;
  const user = makeUser();
  const service = createAuthService({
    secret,
    userModel: {
      findOne: () => ({
        select: async (fields) => { selected = fields; return user; },
      }),
    },
  });

  const result = await service.login({ email: "student@utg.edu.gm", password: "StrongPass123" });
  assert.equal(selected, "+password");
  assert.equal(result.user.role, "student");
  assert.equal(jwt.verify(result.accessToken, secret).sub, user.id);
});

test("login uses a generic error for invalid credentials", async () => {
  const service = createAuthService({
    secret,
    userModel: {
      findOne: () => ({ select: async () => null }),
    },
  });

  await assert.rejects(
    () => service.login({ email: "missing@utg.edu.gm", password: "wrong" }),
    (error) => error instanceof AppError && error.statusCode === 401 && error.code === "INVALID_CREDENTIALS"
  );
});

test("deactivated users cannot log in", async () => {
  const service = createAuthService({
    secret,
    userModel: {
      findOne: () => ({ select: async () => makeUser({ isActive: false }) }),
    },
  });

  await assert.rejects(
    () => service.login({ email: "student@utg.edu.gm", password: "StrongPass123" }),
    (error) => error instanceof AppError && error.statusCode === 403
  );
});
