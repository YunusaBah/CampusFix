import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/environment.js";
import healthRoutes from "./routes/healthRoutes.js";
import notFoundMiddleware from "./middleware/notFoundMiddleware.js";
import errorMiddleware from "./middleware/errorMiddleware.js";

const app = express();

// Apply secure HTTP headers before registering application routes.
app.use(helmet());

// Only the configured frontend origin may read credentialed API responses.
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Keep request bodies bounded to reduce unnecessary memory consumption.
// File uploads will use a dedicated upload flow rather than large JSON bodies.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// Health endpoints are intentionally available before authentication is added.
app.use("/api/v1/health", healthRoutes);

// Unknown routes are converted into the same error format as other API errors.
app.use(notFoundMiddleware);

// Express error middleware must be registered last.
app.use(errorMiddleware);

export default app;
