// Creates the Coming Soon and settings tables if the database doesn't have them.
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

const file = new URL("../prisma/migrations/20261231120000_coming_soon_and_settings/migration.sql", import.meta.url);
const statements = readFileSync(file, "utf8")
  .replace(/^--.*$/gm, "")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

const db = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
await db.batch(statements, "write");
console.log("ensure-tables: up to date.");
db.close();
