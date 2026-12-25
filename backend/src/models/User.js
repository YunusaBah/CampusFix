import mongoose from "mongoose";
import { hashPassword, comparePassword } from "../utils/password.js";

const userSchema = new mongoose.Schema(
  {
    // Store a display name, not a username used for authentication.
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must contain at least 2 characters"],
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    // Lowercase normalization makes email lookup case-insensitive.
    // unique creates the database index; a second index declaration is unnecessary.
    email: {
      type: String,
      required: [true, "Email address is required"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, "Email address is too long"],
      match: [/^[^\s@]+@utg\.edu\.gm$/, "Use your official UTG email address (example@utg.edu.gm)"],
    },
    // Excluded from normal queries and always removed from serialized output.
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must contain at least 8 characters"],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [25, "Phone number cannot exceed 25 characters"],
      default: null,
    },
    role: {
      type: String,
      enum: {
        values: ["student", "admin", "maintenance"],
        message: "Role must be student, admin or maintenance",
      },
      default: "student",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_document, returnedObject) {
        delete returnedObject.password;
        delete returnedObject.__v;
        return returnedObject;
      },
    },
    toObject: {
      transform(_document, returnedObject) {
        delete returnedObject.password;
        delete returnedObject.__v;
        return returnedObject;
      },
    },
  }
);

// Hash only when the password is new or has actually changed.
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await hashPassword(this.password);
});

/**
 * Explicitly select the password field when authenticating, then use this
 * method to compare a login candidate. The hash itself is never returned.
 */
userSchema.methods.comparePassword = function (candidatePassword) {
  return comparePassword(candidatePassword, this.password);
};

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
