import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/environment.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import issueRoutes from "./routes/issueRoutes.js";
import userManagementRoutes from "./routes/userManagementRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import notFoundMiddleware from "./middleware/notFoundMiddleware.js";
import errorMiddleware from "./middleware/errorMiddleware.js";
import apiRateLimit from "./middleware/apiRateLimit.js";

const app = express();
// Render terminates public traffic at one trusted reverse-proxy hop. In local
// development and tests, ignore forwarded headers supplied by direct clients.
app.set("trust proxy", env.NODE_ENV === "production" ? 1 : false);
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  // A callback is required to reject disallowed origins; a string origin only\n  // controls the response header and still lets the request reach controllers.\n  origin: (origin, callback) => {\n    if (!origin || origin === env.CLIENT_URL) return callback(null, true);\n    return callback(new Error("Not allowed by CORS"));\n  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
// Apply a per-client API budget before parsing request bodies. Health probes
// are skipped by the limiter so hosting platforms can always check liveness.
app.use("/api/v1", apiRateLimit);
app.use(express.json({ limit: "1mb" }));
// No API endpoint needs deeply nested URL-encoded form data.
app.use(express.urlencoded({ extended: false, limit: "16kb" }));
app.use(cookieParser());
// Health checks are public for hosting-platform availability probes.
app.use("/api/v1/health", healthRoutes);
// Registration, login and current-account routes.
app.use("/api/v1/auth", authRoutes);
// Issue reporting and resolution workflows.
app.use("/api/v1/issues", issueRoutes);
// Comment threads are nested under issues for reading/creation and addressed
// directly by comment ID for editing/deletion.
app.use("/api/v1", commentRoutes);
// Authenticated, role-scoped dashboard summaries.
app.use("/api/v1/dashboard", dashboardRoutes);
// Administrative account directory and lifecycle controls.
app.use("/api/v1/users", userManagementRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use(notFoundMiddleware);
app.use(errorMiddleware);
export default app;
