import "dotenv/config";
import { z } from "zod";
const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required").refine(
    (value) => value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
    "MONGODB_URI must be a valid MongoDB connection URI"
  ),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must contain at least 32 characters"),
  JWT_EXPIRES_IN: z.string().min(2).default("1d"),
  CLIENT_URL: z.string().url("CLIENT_URL must be a valid URL"),
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().trim().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().min(1).optional(),
}).superRefine((value, context) => {
  const values = [value.CLOUDINARY_CLOUD_NAME, value.CLOUDINARY_API_KEY, value.CLOUDINARY_API_SECRET];
  const count = values.filter(Boolean).length;
  if (count !== 0 && count !== values.length) {
    context.addIssue({ code: "custom", path: ["CLOUDINARY_CLOUD_NAME"], message: "Configure all three Cloudinary credentials together" });
  }
});
export const parseEnvironment = (source) => environmentSchema.safeParse(source);
const result = parseEnvironment(process.env);
if (!result.success) {
  console.error("Invalid environment configuration:");
  for (const issue of result.error.issues) console.error(`- ${issue.path.join(".")}: ${issue.message}`);
  process.exit(1);
}
export const env = Object.freeze(result.data);
