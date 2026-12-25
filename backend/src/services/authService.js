import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/environment.js";
import AppError from "../utils/AppError.js";

// Inject dependencies to make authentication logic testable without a live database.
export const createAuthService = ({
  userModel = User,
  tokenLibrary = jwt,
  secret = env.JWT_SECRET,
  expiresIn = env.JWT_EXPIRES_IN,
} = {}) => {
  const createAccessToken = (user) =>
    tokenLibrary.sign(
      { sub: user.id ?? String(user._id) },
      secret,
      {
        algorithm: "HS256",
        expiresIn,
        issuer: "campusfix-api",
        audience: "campusfix-client",
      }
    );

  const assertUtgEmail = (email) => {\n    if (!/^[^\\s@]+@utg\\.edu\\.gm$/i.test(email || "")) {\n      throw new AppError("Please use your official UTG email address (example@utg.edu.gm).", 400, "UTG_EMAIL_REQUIRED");\n    }\n  };\n\n  const register = async ({ name, email, password, phone }) => {\n    assertUtgEmail(email);
    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      throw new AppError("An account with this email already exists", 409, "EMAIL_ALREADY_REGISTERED");
    }

    // Never accept a role from public registration input.
    const user = await userModel.create({
      name,
      email,
      password,
      ...(phone ? { phone } : {}),
      role: "student",
    });

    return {
      user: user.toJSON(),
      accessToken: createAccessToken(user),
    };
  };

  const login = async ({ email, password }) => {\n    assertUtgEmail(email);
    // Password is select:false in the schema and must be explicitly requested.
    const user = await userModel.findOne({ email }).select("+password");

    // Use the same response for unknown email and incorrect password.
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
    }

    if (!user.isActive) {
      throw new AppError("This account has been deactivated", 403, "ACCOUNT_DEACTIVATED");
    }

    return {
      user: user.toJSON(),
      accessToken: createAccessToken(user),
    };
  };

  return Object.freeze({ register, login });
};

const authService = createAuthService();
export default authService;
