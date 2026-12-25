import { z } from "zod";

// bcrypt only considers the first 72 UTF-8 bytes; reject longer input explicitly.
const passwordSchema = z.string()
  .min(8, "Password must contain at least 8 characters")
  .max(72, "Password must not exceed 72 characters")
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, {
    message: "Password must not exceed 72 UTF-8 bytes",
  });

// Public registration deliberately excludes role and isActive fields.
// Every self-registered account is a student; privileged roles are provisioned separately.
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254).regex(/^[^\s@]+@utg\.edu\.gm$/i, "Please use your official UTG email address (example@utg.edu.gm).").transform((value) => value.toLowerCase()),
  password: passwordSchema,
  phone: z.string().trim().max(25).optional().or(z.literal("")),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).regex(/^[^\s@]+@utg\.edu\.gm$/i, "Please use your official UTG email address (example@utg.edu.gm).").transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(72).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password must not exceed 72 UTF-8 bytes"
  ),
}).strict();
