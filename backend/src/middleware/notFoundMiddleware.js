import AppError from "../utils/AppError.js";

// This middleware runs only when no registered route matched the request.
const notFoundMiddleware = (req, res, next) => {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.originalUrl}`,
      404,
      "ROUTE_NOT_FOUND"
    )
  );
};

export default notFoundMiddleware;
