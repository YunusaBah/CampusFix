import test from "node:test";
import assert from "node:assert/strict";
import { parseEnvironment } from "../src/config/environment.js";

const validEnvironment = {
  NODE_ENV: "test",
  PORT: "5000",
  MONGODB_URI: "mongodb+srv://example.invalid/campusfix",
  JWT_SECRET: "a".repeat(64),
  CLIENT_URL: "http://localhost:5173",
};

test("environment parser accepts valid configuration", () => {
  const result = parseEnvironment(validEnvironment);

  assert.equal(result.success, true);
  assert.equal(result.data.PORT, 5000);
  assert.equal(result.data.NODE_ENV, "test");
});

test("environment parser rejects a weak JWT secret", () => {
  const result = parseEnvironment({
    ...validEnvironment,
    JWT_SECRET: "too-short",
  });

  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "JWT_SECRET"));
});

test("environment parser rejects an invalid MongoDB URI", () => {
  const result = parseEnvironment({
    ...validEnvironment,
    MONGODB_URI: "https://not-a-mongodb-uri.example",
  });

  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "MONGODB_URI"));
});

test("environment parser accepts complete Cloudinary credentials", () => {
  const result = parseEnvironment({ ...validEnvironment, CLOUDINARY_CLOUD_NAME: "campusfix", CLOUDINARY_API_KEY: "key", CLOUDINARY_API_SECRET: "secret" });
  assert.equal(result.success, true);
});

test("environment parser rejects partial Cloudinary credentials", () => {
  const result = parseEnvironment({ ...validEnvironment, CLOUDINARY_CLOUD_NAME: "campusfix", CLOUDINARY_API_KEY: "key" });
  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "CLOUDINARY_CLOUD_NAME"));
});

test("environment parser rejects an invalid port", () => {
  const result = parseEnvironment({
    ...validEnvironment,
    PORT: "70000",
  });

  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "PORT"));
});
