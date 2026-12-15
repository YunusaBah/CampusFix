import { z } from "zod";
const objectId = z.string().regex(/^[a-f\\d]{24}$/i, "A valid user identifier is required");
const passwordSchema = z.string().min(8, "Password must contain at least 8 characters")
  .max(72, "Password must not exceed 72 characters")
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, {
    message: "Password must not exceed 72 UTF-8 bytes",
  });
export const userParamsSchema = z.object({ id: objectId }).strict();
export const createMaintenanceUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: passwordSchema,
  phone: z.string().trim().max(25).optional().or(z.literal("")),
}).strict();
export const updateManagedUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(25).nullable().optional(),
  role: z.enum(["student", "admin", "maintenance"]).optional(),
  isActive: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: "At least one editable user field is required",
});
export const userQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  role: z.enum(["student", "admin", "maintenance"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  sort: z.enum(["newest", "oldest", "name"]).default("newest"),
}).strict();
