import "dotenv/config";
import { z } from "zod";

// Keep environment parsing in one place so invalid configuration is caught
// before the HTTP server starts accepting requests.
const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required")
    .refine(
      (value) => value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
      "MONGODB_URI must be a valid MongoDB connection URI"
    ),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must contain at least 32 characters"),
  CLIENT_URL: z.string().url("CLIENT_URL must be a valid URL"),
});

// Export the parser separately so configuration rules can be unit-tested
// without mutating the real process environment.
export const parseEnvironment = (source) => environmentSchema.safeParse(source);

const result = parseEnvironment(process.env);

if (!result.success) {
  // Never print environment values: validation output should reveal field names
  // and safe validation messages only, not credentials or connection strings.
  console.error("Invalid environment configuration:");
  for (const issue of result.error.issues) {
    console.error(`- ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = Object.freeze(result.data);
