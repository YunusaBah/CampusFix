import { env } from "./config/environment.js";
import app from "./app.js";
import connectDB, { disconnectDB } from "./config/database.js";
import { closeHttpServer } from "./utils/closeHttpServer.js";

let httpServer;
let isShuttingDown = false;

/**
 * Stop accepting new requests, finish active connections, then close MongoDB.
 * The timeout prevents a stuck connection from keeping the process alive.
 */
const shutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${signal} received. Gracefully shutting down CampusFix...`);

  const forceShutdownTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out; forcing process exit.");
    process.exit(1);
  }, 10000);

  forceShutdownTimer.unref();

  try {
    // A listen error (for example EADDRINUSE) means the server never started.
    // closeHttpServer safely skips close() when there is no active listener.
    await closeHttpServer(httpServer);
  } catch (error) {
    console.error("HTTP server close failed:", error);
    exitCode = 1;
  }

  try {
    // Always release the database connection, even if closing HTTP failed.
    await disconnectDB();
  } catch (error) {
    console.error("Database shutdown failed:", error);
    exitCode = 1;
  } finally {
    clearTimeout(forceShutdownTimer);
    process.exitCode = exitCode;
  }
};

const startServer = async () => {
  try {
    // Do not accept API traffic until the required database is available.
    await connectDB();

    httpServer = app.listen(env.PORT, () => {
      // This callback runs only after Node successfully binds the port.
      console.log(`CampusFix API running on port ${env.PORT}`);
      console.log(`Liveness: http://localhost:${env.PORT}/api/v1/health/live`);
      console.log(`Readiness: http://localhost:${env.PORT}/api/v1/health/ready`);
    });

    httpServer.on("error", (error) => {
      console.error("HTTP server error:", error);

      if (error.code === "EADDRINUSE") {
        console.error(`Port ${env.PORT} is already in use. Stop the process using it or configure a different PORT.`);
      }

      void shutdown("HTTP_SERVER_ERROR", 1);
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
  void shutdown("UNHANDLED_REJECTION", 1);
});

await startServer();
