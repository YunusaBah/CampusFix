import { rateLimit } from "express-rate-limit";

/**
 * Apply a shared API request budget while keeping hosting-platform health
 * probes available. The limiter uses Express's resolved client IP; production
 * proxy trust is configured once in app.js for the Render deployment.
 */
export const createApiRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  limit = 120,
  skip = (req) => req.path === "/health" || req.path.startsWith("/health/"),
} = {}) => rateLimit({
  windowMs,
  limit,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    message: "Too many API requests. Please slow down and try again later.",
    code: "API_RATE_LIMITED",
  },
  handler: (_req, res) => res.status(429).json({
    success: false,
    message: "Too many API requests. Please slow down and try again later.",
    code: "API_RATE_LIMITED",
  }),
});

const apiRateLimit = createApiRateLimiter();
export default apiRateLimit;
