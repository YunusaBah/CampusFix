import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";

let server;
let baseUrl;

before(async () => {
  // Use an ephemeral port so tests do not conflict with a developer's server.
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("liveness endpoint returns a standard success response", async () => {
  const response = await fetch(`${baseUrl}/api/v1/health/live`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.status, "ok");
  assert.ok(body.data.timestamp);
});

test("readiness endpoint reports unavailable when MongoDB is disconnected", async () => {
  const response = await fetch(`${baseUrl}/api/v1/health/ready`);
  const body = await response.json();

  assert.equal(response.status, 503);
  assert.equal(body.success, false);
  assert.equal(body.data.status, "not_ready");
  assert.equal(body.data.database, "disconnected");
});

test("unknown API routes return a consistent 404 response", async () => {
  const response = await fetch(`${baseUrl}/api/v1/does-not-exist`);
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.equal(body.success, false);
  assert.equal(body.code, "ROUTE_NOT_FOUND");
});

test("malformed JSON returns a controlled client error", async () => {
  const response = await fetch(`${baseUrl}/api/v1/example`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{ invalid json",
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.success, false);
  assert.equal(body.code, "INVALID_JSON");
});
