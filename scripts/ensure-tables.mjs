// Creates the Coming Soon, settings and photo tables if the database doesn't have them.
// Part of `npm run build`, so a deploy brings the hosted database up to date
// with the code before the pages that read these tables are built. It only adds
// tables (IF NOT EXISTS); it never changes or removes existing data.
import "dotenv/config";
import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("ensure-tables: DATABASE_URL is not set, skipping.");
  process.exit(0);
}

// Every migration listed here must be safe to run again.
const MIGRATIONS = ["20261231120000_coming_soon_and_settings", "20261231170000_stored_images"];
const statements = MIGRATIONS.map((m) => readFileSync(new URL(`../prisma/migrations/${m}/migration.sql`, import.meta.url), "utf8"))
  .join("\n")
  .replace(/^--.*$/gm, "")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

const db = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
await db.batch(statements, "write");
console.log("ensure-tables: up to date.");
db.close();
