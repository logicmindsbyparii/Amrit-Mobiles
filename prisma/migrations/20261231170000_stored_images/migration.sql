-- IF NOT EXISTS: scripts/ensure-tables.mjs also runs this file on every deploy.
-- CreateTable
CREATE TABLE IF NOT EXISTS "StoredImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "contentType" TEXT NOT NULL,
    "data" BLOB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
