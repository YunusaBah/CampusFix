import { Router } from "express";
import mongoose from "mongoose";
import { sendSuccess } from "../utils/apiResponse.js";

const router = Router();

const databaseStates = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

// Liveness confirms that the Node.js process and Express application respond.
router.get("/live", (req, res) => {
  return sendSuccess(res, {
    message: "CampusFix API is alive",
    data: {
      status: "ok",
      timestamp: new Date().toISOString(),
    },
  });
});

// Readiness confirms that the application can serve requests requiring MongoDB.
router.get("/ready", (req, res) => {
  const databaseState = mongoose.connection.readyState;
  const isReady = databaseState === 1;

  return res.status(isReady ? 200 : 503).json({
    success: isReady,
    message: isReady ? "CampusFix API is ready" : "CampusFix API is not ready",
    data: {
      status: isReady ? "ready" : "not_ready",
      database: databaseStates[databaseState] ?? "unknown",
      timestamp: new Date().toISOString(),
    },
  });
});

// Preserve the original health-check URL for existing local tooling.
router.get("/", (req, res) => {
  const databaseState = mongoose.connection.readyState;
  const isReady = databaseState === 1;

  return res.status(isReady ? 200 : 503).json({
    success: isReady,
    message: isReady ? "CampusFix API is ready" : "CampusFix API is not ready",
    data: {
      status: isReady ? "ready" : "not_ready",
      database: databaseStates[databaseState] ?? "unknown",
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
