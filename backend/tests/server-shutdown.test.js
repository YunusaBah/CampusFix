import test from "node:test";
import assert from "node:assert/strict";
import { closeHttpServer } from "../src/utils/closeHttpServer.js";

test("shutdown safely skips an HTTP server that never started listening", async () => {
  let closeCalled = false;
  const server = {
    listening: false,
    close() {
      closeCalled = true;
      throw new Error("ERR_SERVER_NOT_RUNNING");
    },
  };

  await assert.doesNotReject(() => closeHttpServer(server));
  assert.equal(closeCalled, false);
});

test("shutdown closes an HTTP server that is listening", async () => {
  let closeCalled = false;
  const server = {
    listening: true,
    close(callback) {
      closeCalled = true;
      this.listening = false;
      callback(null);
    },
  };

  await closeHttpServer(server);
  assert.equal(closeCalled, true);
  assert.equal(server.listening, false);
});

test("shutdown reports an HTTP server close failure", async () => {
  const expectedError = new Error("socket close failed");
  const server = {
    listening: true,
    close(callback) {
      callback(expectedError);
    },
  };

  await assert.rejects(() => closeHttpServer(server), expectedError);
});

test("shutdown safely handles a missing HTTP server", async () => {
  await assert.doesNotReject(() => closeHttpServer(undefined));
});
