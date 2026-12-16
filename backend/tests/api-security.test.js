import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import app from "../src/app.js";
import { createApiRateLimiter } from "../src/middleware/apiRateLimit.js";
import AppError from "../src/utils/AppError.js";
import errorMiddleware from "../src/middleware/errorMiddleware.js";

const startServer = async (application) => {
  const server = application.listen(0);
  await new Promise((resolve, reject) => { server.once("listening", resolve); server.once("error", reject); });
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}` };
};
const closeServer = (server) => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
let apiServer;
let apiBaseUrl;
before(async () => { ({ server: apiServer, baseUrl: apiBaseUrl } = await startServer(app)); });
after(async () => { if (apiServer) await closeServer(apiServer); });

test("API responses include baseline Helmet security headers and hide Express fingerprinting", async () => {
  const response = await fetch(`${apiBaseUrl}/api/v1/health/live`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.equal(response.headers.get("x-powered-by"), null);
});
test("CORS allows the stable CampusFix Pages domain and deployment-specific Pages hostnames", async () => {
  for (const origin of [
    "https://campusfix-utg.pages.dev",
    "https://d049e698.campusfix-utg.pages.dev",
    "https://6ab76e26.campusfix-utg.pages.dev",
  ]) {
    const response = await fetch(`${apiBaseUrl}/api/v1/health/live`, { headers: { Origin: origin } });
    assert.equal(response.status, 200, `expected ${origin} to be allowed`);
    assert.equal(response.headers.get("access-control-allow-origin"), origin);
  }
});
test("CORS preflight permits authenticated JSON requests from a deployment-specific Pages hostname", async () => {
  const origin = "https://6ab76e26.campusfix-utg.pages.dev";
  const response = await fetch(`${apiBaseUrl}/api/v1/users/maintenance`, {
    method: "OPTIONS",
    headers: {
      Origin: origin,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type",
    },
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
  assert.match(response.headers.get("access-control-allow-methods") || "", /POST/);
});
test("CORS rejects an unapproved browser origin", async () => {
  const response = await fetch(`${apiBaseUrl}/api/v1/health/live`, { headers: { Origin: "https://untrusted.example" } });
  const body = await response.json();
  assert.equal(response.status, 403);
  assert.equal(body.code, "CORS_ORIGIN_DENIED");
});
test("API rate limiter returns a consistent 429 response and standard headers", async () => {
  const application = express();
  application.use("/api/v1", createApiRateLimiter({ windowMs: 60_000, limit: 2 }));
  application.get("/api/v1/resource", (_req, res) => res.json({ success: true }));
  const { server, baseUrl } = await startServer(application);
  try {
    const first = await fetch(`${baseUrl}/api/v1/resource`);
    const second = await fetch(`${baseUrl}/api/v1/resource`);
    const third = await fetch(`${baseUrl}/api/v1/resource`);
    const body = await third.json();
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(third.status, 429);
    assert.equal(body.success, false);
    assert.equal(body.code, "API_RATE_LIMITED");
    assert.ok(third.headers.get("ratelimit"));
    assert.equal(third.headers.get("x-ratelimit-limit"), null);
  } finally { await closeServer(server); }
});
test("health probes are excluded from the API rate limit", async () => {
  const application = express();
  application.use("/api/v1", createApiRateLimiter({ windowMs: 60_000, limit: 1, skip: (req) => req.path === "/health/live" }));
  application.get("/api/v1/health/live", (_req, res) => res.json({ status: "ok" }));
  application.get("/api/v1/resource", (_req, res) => res.json({ success: true }));
  const { server, baseUrl } = await startServer(application);
  try {
    const firstHealth = await fetch(`${baseUrl}/api/v1/health/live`);
    const secondHealth = await fetch(`${baseUrl}/api/v1/health/live`);
    const firstApi = await fetch(`${baseUrl}/api/v1/resource`);
    const secondApi = await fetch(`${baseUrl}/api/v1/resource`);
    assert.equal(firstHealth.status, 200);
    assert.equal(secondHealth.status, 200);
    assert.equal(firstApi.status, 200);
    assert.equal(secondApi.status, 429);
  } finally { await closeServer(server); }
});
test("forwarded client IP headers are not trusted outside production", () => {
  assert.equal(app.get("trust proxy"), false);
  assert.equal(app.get("x-powered-by"), false);
});
test("production error responses omit internal stack traces and validation details", () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  let statusCode;
  let responseBody;
  const response = { status(code) { statusCode = code; return this; }, json(body) { responseBody = body; return this; } };
  try {
    errorMiddleware(new AppError("Safe client message", 422, "VALIDATION_ERROR", [{ field: "privateField", message: "internal detail" }]), {}, response, () => {});
    assert.equal(statusCode, 422);
    assert.equal(responseBody.message, "Safe client message");
    assert.equal(Object.hasOwn(responseBody, "details"), false);
    assert.equal(Object.hasOwn(responseBody, "stack"), false);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
test("oversized JSON payloads return a controlled 413 response", async () => {
  const payload = JSON.stringify({ content: "x".repeat(1024 * 1024) });
  const response = await fetch(`${apiBaseUrl}/api/v1/example`, { method: "POST", headers: { "Content-Type": "application/json" }, body: payload });
  const body = await response.json();
  assert.equal(response.status, 413);
  assert.equal(body.code, "PAYLOAD_TOO_LARGE");
  assert.equal(body.message, "Request payload exceeds the permitted size limit");
});
