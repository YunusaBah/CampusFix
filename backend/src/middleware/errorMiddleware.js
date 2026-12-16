import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

/**
 * Convert known framework/database errors into safe, consistent API responses.
 * Unexpected errors are logged on the server but never expose stack traces
 * or internal implementation details to API consumers.
 */
const errorMiddleware = (error, req, res, next) => {
  let normalizedError = error;

  // Invalid JSON sent to express.json().
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    normalizedError = new AppError("Request body contains invalid JSON", 400, "INVALID_JSON");
  }

  // Mongoose rejects malformed document identifiers with a CastError.
  if (error instanceof mongoose.Error.CastError) {
    normalizedError = new AppError("The supplied resource identifier is invalid", 400, "INVALID_IDENTIFIER");
  }

  // Mongoose schema validation failures.
  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    normalizedError = new AppError("Request data failed validation", 422, "VALIDATION_ERROR", details);
  }

  // MongoDB unique-index violations (for example, a duplicate email address).
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern ?? {})[0] ?? "field";
    normalizedError = new AppError(`${field} already exists`, 409, "DUPLICATE_RESOURCE");
  }

  // Convert raw image-body limit failures into a stable client error.
  if (error?.type === "entity.too.large") {
    normalizedError = new AppError("Request payload exceeds the permitted size limit", 413, "PAYLOAD_TOO_LARGE");
  }

  // CORS rejects an origin that is not permitted by the configured policy.
  if (error?.message === "Not allowed by CORS") {
    normalizedError = new AppError("This origin is not allowed to access the API", 403, "CORS_ORIGIN_DENIED");
  }

  const statusCode = Number.isInteger(normalizedError.statusCode)
    ? normalizedError.statusCode
    : 500;
  const isProduction = process.env.NODE_ENV === "production";

  if (statusCode >= 500) {
    console.error("API error:", error);
  }

  const response = {
    success: false,
    message:
      statusCode === 500 && isProduction
        ? "An unexpected server error occurred"
        : normalizedError.message || "An unexpected server error occurred",
    code: normalizedError.code || "INTERNAL_SERVER_ERROR",
  };

  if (normalizedError.details !== undefined && !isProduction) {
    response.details = normalizedError.details;
  }

  if (!isProduction && normalizedError.stack) {
    response.stack = normalizedError.stack;
  }

  return res.status(statusCode).json(response);
};

export default errorMiddleware;
