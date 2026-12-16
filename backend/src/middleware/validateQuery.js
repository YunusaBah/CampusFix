import AppError from "../utils/AppError.js";

// Validate query-string filters separately from JSON request bodies.
const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return next(new AppError("Query parameters failed validation", 422, "VALIDATION_ERROR", details));
  }
  req.validatedQuery = result.data;
  return next();
};

export default validateQuery;
