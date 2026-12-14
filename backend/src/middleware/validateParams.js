import AppError from "../utils/AppError.js";

// Validate route identifiers before database queries are attempted.
const validateParams = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.params);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return next(new AppError("Route parameters failed validation", 400, "INVALID_IDENTIFIER", details));
  }
  req.validatedParams = result.data;
  return next();
};

export default validateParams;
