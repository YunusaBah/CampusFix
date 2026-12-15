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
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("comment routes require authentication", async () => {
  for (const path of [
    "/api/v1/issues/65f000000000000000000001/comments",
    "/api/v1/comments/65f000000000000000000001",
  ]) {
    const response = await fetch(baseUrl + path);
    const body = await response.json();
    assert.equal(response.status, 401);
    assert.equal(body.code, "AUTHENTICATION_REQUIRED");
  }
});

test("comment creation requires authentication before request validation", async () => {
  const response = await fetch(baseUrl + "/api/v1/issues/65f000000000000000000001/comments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.code, "AUTHENTICATION_REQUIRED");
});
