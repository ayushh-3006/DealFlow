import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const postgresUrlSchema = z
  .string()
  .trim()
  .min(1, "Connection URL must not be empty")
  .refine(
    (value) => value.startsWith("postgres://") || value.startsWith("postgresql://"),
    "Must be a valid PostgreSQL connection URL (postgres:// or postgresql://)"
  );

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z
    .string()
    .trim()
    .min(1, "CORS_ORIGIN must not be empty")
    .default("http://localhost:3000")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    )
    .refine(
      (origins) =>
        origins.length > 0 &&
        origins.every((origin) => {
          try {
            const parsed = new URL(origin);
            return parsed.protocol === "http:" || parsed.protocol === "https:";
          } catch {
            return false;
          }
        }),
      "CORS_ORIGIN must contain valid http(s) origin URL(s)"
    ),
  DATABASE_URL: postgresUrlSchema,
  DIRECT_URL: postgresUrlSchema,
  CLERK_PUBLISHABLE_KEY: z.string().trim().min(1).optional(),
  CLERK_SECRET_KEY: z.string().trim().min(1).optional(),
  DEMO_CLERK_USER_ID: z.string().trim().min(1).optional(),
  GROQ_API_KEY: z.string().trim().min(1).optional(),
  GROQ_MODEL: z.string().trim().min(1).default("openai/gpt-oss-20b"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const env = parsed.data;
