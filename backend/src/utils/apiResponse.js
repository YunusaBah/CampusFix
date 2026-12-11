/**
 * Send a consistent success response from controllers and route handlers.
 * Keeping this shape stable makes frontend integration predictable.
 */
export const sendSuccess = (res, {
  statusCode = 200,
  message = "Request completed successfully",
  data = null,
  meta = undefined,
} = {}) => {
  const response = {
    success: true,
    message,
    data,
  };

  if (meta !== undefined) {
    response.meta = meta;
  }

  return res.status(statusCode).json(response);
};
