import { env } from "./config/environment.js";
import app from "./app.js";
import connectDB, { disconnectDB } from "./config/database.js";

let httpServer;
let isShuttingDown = false;

/**
 * Stop accepting new requests, finish active connections, then close MongoDB.
 * The timeout prevents a stuck connection from keeping the process alive.
 */
const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${signal} received. Gracefully shutting down CampusFix...`);

  const forceShutdownTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out; forcing process exit.");
    process.exit(1);
  }, 10000);

  forceShutdownTimer.unref();

  try {
    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((error) => (error ? reject(error) : resolve()));
      });
    }

    await disconnectDB();
    clearTimeout(forceShutdownTimer);
    process.exitCode = 0;
  } catch (error) {
    console.error("Error during graceful shutdown:", error);
    process.exitCode = 1;
  }
};

const startServer = async () => {
  try {
    // Do not accept API traffic until the required database is available.
    await connectDB();

    httpServer = app.listen(env.PORT, () => {
      console.log(`CampusFix API running on port ${env.PORT}`);
      console.log(`Liveness: http://localhost:${env.PORT}/api/v1/health/live`);
      console.log(`Readiness: http://localhost:${env.PORT}/api/v1/health/ready`);
    });

    httpServer.on("error", (error) => {
      console.error("HTTP server error:", error);
      process.exitCode = 1;
      void shutdown("HTTP_SERVER_ERROR");
    });
  } catch (error) {
    console.error("CampusFix startup failed:", error.message);
    await disconnectDB().catch((disconnectError) => {
      console.error("Database cleanup failed:", disconnectError.message);
    });
    process.exitCode = 1;
  }
};

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));

// Unhandled promise rejections are fatal: stop safely rather than run in an
// unknown application state.
process.on("unhandledRejection", (error) => {
  console.error("Unhandled promise rejection:", error);
  void shutdown("UNHANDLED_REJECTION");
});

await startServer();
