import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/environment.js";
import AppError from "../utils/AppError.js";

// Dependency injection keeps bearer-token verification independently testable.
export const createAuthenticate = ({
  userModel = User,
  tokenLibrary = jwt,
  secret = env.JWT_SECRET,
} = {}) => async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith("Bearer ")) {
      throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED");
    }

    const token = authorization.slice(7).trim();
    if (!token) {
      throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED");
    }

    const payload = tokenLibrary.verify(token, secret, {
      algorithms: ["HS256"],
      issuer: "campusfix-api",
      audience: "campusfix-client",
    });

    if (typeof payload.sub !== "string" || !payload.sub) {
      throw new AppError("Invalid authentication token", 401, "INVALID_TOKEN");
    }

    // Load current account state and role from the database instead of trusting
    // stale role or activation claims embedded in a long-lived token.
    const user = await userModel.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new AppError("This account is unavailable", 401, "ACCOUNT_UNAVAILABLE");
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    return next(new AppError("Authentication token is invalid or expired", 401, "INVALID_TOKEN"));
  }
};

const authenticate = createAuthenticate();
export default authenticate;
