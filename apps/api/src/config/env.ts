import { config as loadEnv } from "dotenv";
import { z } from "zod";

loadEnv();
loadEnv({ path: "../../.env" });

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().positive().optional(),
  API_PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  JWT_SECRET: z.string().min(16).default("dev-only-jwt-secret-change-in-prod"),
  PROOF_SIGNING_SECRET: z
    .string()
    .min(16)
    .default("dev-only-proof-secret-change-in-prod"),
  PEY_MODE: z.enum(["mock", "live"]).default("mock"),
  PEY_API_BASE_URL: z.string().url().default("https://api.pey.mx"),
  PEY_API_KEY: z.string().default(""),
  PEY_WEBHOOK_SECRET: z.string().default(""),
});

export const env = EnvSchema.parse(process.env);
