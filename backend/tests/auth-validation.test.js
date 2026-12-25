import test from "node:test";
import assert from "node:assert/strict";
import { registerSchema, loginSchema } from "../src/validators/authValidator.js";

test("registration normalizes email and accepts only public student fields", () => {
  const result = registerSchema.safeParse({
    name: "  Campus Student ",
    email: " STUDENT@UTG.EDU.GM ",
    password: "StrongPass123",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.email, "student@utg.edu.gm");
  assert.equal(result.data.name, "Campus Student");
  assert.equal(Object.hasOwn(result.data, "role"), false);
});

test("registration rejects email addresses outside the exact UTG domain", () => {
  for (const email of ["student@gmail.com", "student@utg.com", "student@utg.edu.gm.example.com"]) {
    assert.equal(registerSchema.safeParse({ name: "Campus Student", email, password: "StrongPass123" }).success, false);
  }
});

test("registration rejects attempts to assign privileged roles", () => {
  const result = registerSchema.safeParse({
    name: "Campus Student",
    email: "student@utg.edu.gm",
    password: "StrongPass123",
    role: "admin",
  });

  assert.equal(result.success, false);
});

test("registration rejects invalid email and weak passwords", () => {
  assert.equal(registerSchema.safeParse({
    name: "Campus Student",
    email: "invalid",
    password: "short",
  }).success, false);
});

test("login accepts normalized email and requires a password", () => {
  const result = loginSchema.safeParse({
    email: " STUDENT@UTG.EDU.GM ",
    password: "StrongPass123",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.email, "student@utg.edu.gm");
  assert.equal(loginSchema.safeParse({ email: "student@utg.edu.gm" }).success, false);
});

test("login rejects email addresses outside the exact UTG domain", () => {
  for (const email of ["student@gmail.com", "student@utg.com", "student@utg.edu.gm.example.com"]) {
    assert.equal(loginSchema.safeParse({ email, password: "StrongPass123" }).success, false);
  }
});

test("login rejects unexpected properties", () => {
  assert.equal(loginSchema.safeParse({
    email: "student@utg.edu.gm",
    password: "StrongPass123",
    role: "admin",
  }).success, false);
});
