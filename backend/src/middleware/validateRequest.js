import AppError from "../utils/AppError.js";

// Validate and normalize request bodies before controller logic runs.
const validateRequest = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return next(new AppError("Request data failed validation", 422, "VALIDATION_ERROR", details));
  }

  req.body = result.data;
  return next();
};

export default validateRequest;
