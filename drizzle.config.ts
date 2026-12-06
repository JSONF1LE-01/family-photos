import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Picks up .env.local locally; on Vercel the variables are already set.
loadEnvConfig(process.cwd());

export default defineConfig({
  schema: "./lib/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
