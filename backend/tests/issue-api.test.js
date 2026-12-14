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
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("issue routes reject unauthenticated requests", async () => {
  const response = await fetch(`${baseUrl}/api/v1/issues`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.equal(body.code, "AUTHENTICATION_REQUIRED");
});

test("issue creation route rejects unauthenticated requests before validation", async () => {
  const response = await fetch(`${baseUrl}/api/v1/issues`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.code, "AUTHENTICATION_REQUIRED");
});
