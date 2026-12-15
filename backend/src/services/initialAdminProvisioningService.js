import User from "../models/User.js";
import { passwordPolicy } from "../utils/password.js";
import AppError from "../utils/AppError.js";

// The initial administrator identity is fixed in code. It cannot be supplied
// as an arbitrary email or role through a public request or command-line flag.
export const INITIAL_ADMIN_EMAIL = "admincampusfix@utg.edu.gm";

/**
 * Create the one permitted bootstrap administrator.
 *
 * This operation deliberately refuses to adopt or modify an existing account.
 * Once any active administrator exists, normal admin-only user management
 * becomes the only supported way to manage staff roles.
 */
export const createInitialAdminProvisioningService = ({ userModel = User } = {}) => {
  const provision = async ({ name, password }) => {
    const normalizedName = typeof name === "string" ? name.trim() : "";

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      throw new AppError("Administrator name must be between 2 and 80 characters", 400, "INVALID_ADMIN_NAME");
    }

    if (typeof password !== "string" || password.length < passwordPolicy.minLength) {
      throw new AppError(`Password must contain at least ${passwordPolicy.minLength} characters`, 400, "INVALID_ADMIN_PASSWORD");
    }

    if (Buffer.byteLength(password, "utf8") > passwordPolicy.maxBcryptBytes) {
      throw new AppError(`Password must not exceed ${passwordPolicy.maxBcryptBytes} UTF-8 bytes`, 400, "INVALID_ADMIN_PASSWORD");
    }

    // Never convert an existing student/staff account into an administrator.
    const existingAccount = await userModel.findOne({ email: INITIAL_ADMIN_EMAIL });
    if (existingAccount) {
      throw new AppError("The initial administrator email is already registered; no account was changed", 409, "INITIAL_ADMIN_ALREADY_EXISTS");
    }

    const activeAdminCount = await userModel.countDocuments({ role: "admin", isActive: true });
    if (activeAdminCount > 0) {
      throw new AppError("An active administrator already exists; use the admin user-management workflow", 409, "ADMIN_ALREADY_PROVISIONED");
    }

    // User's pre-save hook applies bcrypt hashing with the application's
    // standard cost factor. Plain-text credentials are never persisted.
    const administrator = new userModel({
      name: normalizedName,
      email: INITIAL_ADMIN_EMAIL,
      password,
      role: "admin",
      isActive: true,
    });

    await administrator.save();
    return administrator;
  };

  return Object.freeze({ provision });
};

const initialAdminProvisioningService = createInitialAdminProvisioningService();
export default initialAdminProvisioningService;
