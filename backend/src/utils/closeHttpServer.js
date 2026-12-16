/**
 * Close an HTTP server only when it is actively listening.
 *
 * Node emits ERR_SERVER_NOT_RUNNING when close() is called after listen()
 * has failed (for example, because another process owns the requested port).
 */
export const closeHttpServer = async (server) => {
  if (!server?.listening) return;

  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
};
