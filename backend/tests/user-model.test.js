import test from "node:test";
import assert from "node:assert/strict";
import User from "../src/models/User.js";
import { hashPassword, comparePassword, passwordPolicy } from "../src/utils/password.js";

test("user schema applies safe defaults and normalizes email", () => {
  const user = new User({
    name: "  Campus Student  ",
    email: " STUDENT@UTG.EDU.GM ",
    password: "StrongPass123",
  });

  assert.equal(user.name, "Campus Student");
  assert.equal(user.email, "student@utg.edu.gm");
  assert.equal(user.role, "student");
  assert.equal(user.isActive, true);
});

test("user schema rejects missing required fields and invalid roles", async () => {
  const user = new User({ name: "A", email: "not-an-email", password: "short", role: "superuser" });
  let validationError;

  try {
    await user.validate();
  } catch (error) {
    validationError = error;
  }

  assert.ok(validationError);
  assert.ok(validationError.errors.name);
  assert.ok(validationError.errors.email);
  assert.ok(validationError.errors.password);
  assert.ok(validationError.errors.role);
});

test("email has one unique index declaration", () => {
  const emailIndexes = User.schema.indexes().filter(([fields]) => fields.email === 1);

  assert.equal(emailIndexes.length, 1);
  assert.equal(emailIndexes[0][1].unique, true);
});

test("password hashing produces a bcrypt hash and verifies the original password", async () => {
  const password = "CampusFix-Secure-2026";
  const hash = await hashPassword(password);

  assert.notEqual(hash, password);
  assert.match(hash, /^\\$2[aby]\\$12\\$/);
  assert.equal(await comparePassword(password, hash), true);
  assert.equal(await comparePassword("incorrect-password", hash), false);
});

test("password policy rejects weak and bcrypt-overlong passwords", async () => {
  assert.equal(passwordPolicy.minLength, 8);
  await assert.rejects(() => hashPassword("short"), /at least 8 characters/);
  await assert.rejects(() => hashPassword("é".repeat(37)), /72 UTF-8 bytes/);
  assert.equal(await comparePassword(undefined, "not-a-hash"), false);
});

test("serialized user documents never expose the password field", () => {
  const user = new User({
    name: "Test Student",
    email: "test@utg.edu.gm",
    password: "StrongPass123",
  });

  assert.equal(Object.hasOwn(user.toJSON(), "password"), false);
  assert.equal(Object.hasOwn(user.toObject(), "password"), false);
});
