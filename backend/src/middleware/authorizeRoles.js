import AppError from "../utils/AppError.js";

const USER_ROLES = new Set(["student", "admin", "maintenance"]);

/**
 * Restrict a route to one or more account roles.
 *
 * Mount this after authenticate so req.user always represents the current
 * active database account, rather than an untrusted role supplied by a client.
 *
 * @param {...string} allowedRoles Roles permitted to access the route.
 * @returns {import("express").RequestHandler}
 */
const authorizeRoles = (...allowedRoles) => {
  if (
    allowedRoles.length === 0 ||
    allowedRoles.some((role) => !USER_ROLES.has(role))
  ) {
    throw new TypeError("authorizeRoles requires one or more valid user roles");
  }

  return (req, res, next) => {
    if (!req.user) {
      return next(
        new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED")
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError("You do not have permission to access this resource", 403, "FORBIDDEN")
      );
    }

    return next();
  };
};

export default authorizeRoles;
