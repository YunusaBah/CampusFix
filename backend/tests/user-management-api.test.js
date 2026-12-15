import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";
let server;
let baseUrl;
before(async () => {
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = "http://127.0.0.1:" + server.address().port;
});
after(async () => {
  if (server) {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
test("user-management routes require authentication", async () => {
  const response = await fetch(baseUrl + "/api/v1/users");
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.equal(body.code, "AUTHENTICATION_REQUIRED");
});
test("user-management writes require authentication before validation", async () => {
  const response = await fetch(baseUrl + "/api/v1/users/507f1f77bcf86cd799439011", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: "admin" }),
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.code, "AUTHENTICATION_REQUIRED");
});

test("maintenance account provisioning requires an authenticated administrator", async () => {
  const response = await fetch(baseUrl + "/api/v1/users/maintenance", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Staff Member", email: "staff@example.com", password: "StrongPass123" }),
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.code, "AUTHENTICATION_REQUIRED");
});
