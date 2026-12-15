import mongoose from "mongoose";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";

const idOf = (value) => String(value?._id ?? value?.id ?? value);
const escapeRegex = (value) => value.replace(/[.*+?^$|(){}[\]\\]/g, "\\$&");
const ensureFound = (user) => {
  if (!user) throw new AppError("User was not found", 404, "USER_NOT_FOUND");
  return user;
};

export const createUserManagementService = ({ userModel = User } = {}) => {
  const list = async (filters) => {
    const query = {};
    if (filters.role) query.role = filters.role;
    if (filters.status) query.isActive = filters.status === "active";
    if (filters.search) {
      const escaped = escapeRegex(filters.search);
      query.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
      ];
    }
    const sort = filters.sort === "oldest" ? { createdAt: 1 }
      : filters.sort === "name" ? { name: 1 } : { createdAt: -1 };
    const [users, total] = await Promise.all([
      userModel.find(query).select("name email phone role isActive createdAt updatedAt")
        .sort(sort).skip((filters.page - 1) * filters.limit).limit(filters.limit),
      userModel.countDocuments(query),
    ]);
    return { users, pagination: {
      page: filters.page, limit: filters.limit, total,
      totalPages: Math.ceil(total / filters.limit),
      hasNextPage: filters.page * filters.limit < total,
      hasPreviousPage: filters.page > 1,
    }};
  };

  // Only the authenticated administrator can reach this service operation
  // through the protected route. The role is fixed here, never accepted from
  // the request, and the User model hashes the supplied password on save.
  const createMaintenance = async (input) => {
    const existing = await userModel.findOne({ email: input.email.toLowerCase() });
    if (existing) throw new AppError("An account with this email already exists", 409, "EMAIL_ALREADY_REGISTERED");
    const user = await userModel.create({
      name: input.name,
      email: input.email.toLowerCase(),
      phone: input.phone ?? null,
      password: input.password,
      role: "maintenance",
      isActive: true,
    });
    return user;
  };

  const getById = async (userId) => {
    if (!mongoose.isValidObjectId(userId))
      throw new AppError("The supplied user identifier is invalid", 400, "INVALID_IDENTIFIER");
    return ensureFound(await userModel.findById(userId)
      .select("name email phone role isActive createdAt updatedAt"));
  };

  const update = async (userId, input, actor) => {
    if (!mongoose.isValidObjectId(userId))
      throw new AppError("The supplied user identifier is invalid", 400, "INVALID_IDENTIFIER");
    const user = ensureFound(await userModel.findById(userId));
    if (idOf(actor) === idOf(user) && (input.role !== undefined || input.isActive === false))
      throw new AppError("You cannot change your own role or deactivate your own account", 409, "SELF_ACCOUNT_CHANGE");
    const removingActiveAdmin = user.role === "admin" && user.isActive
      && ((input.role !== undefined && input.role !== "admin") || input.isActive === false);
    if (removingActiveAdmin) {
      const activeAdmins = await userModel.countDocuments({ role: "admin", isActive: true });
      if (activeAdmins <= 1)
        throw new AppError("The last active administrator cannot be demoted or deactivated", 409, "LAST_ACTIVE_ADMIN");
    }
    for (const field of ["name", "phone", "role", "isActive"])
      if (Object.hasOwn(input, field)) user[field] = input[field];
    await user.save();
    return user;
  };
  return Object.freeze({ list, createMaintenance, getById, update });
};

const userManagementService = createUserManagementService();
export default userManagementService;
