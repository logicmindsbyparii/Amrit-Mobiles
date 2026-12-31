-- IF NOT EXISTS: scripts/ensure-tables.mjs also runs this file on every deploy.
-- CreateTable
CREATE TABLE IF NOT EXISTS "UpcomingPhone" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "tagline" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "launchAt" DATETIME NOT NULL,
    "colours" TEXT NOT NULL DEFAULT '[]',
    "specs" TEXT NOT NULL DEFAULT '{}',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "showBanner" BOOLEAN NOT NULL DEFAULT true,
    "showStrip" BOOLEAN NOT NULL DEFAULT true,
    "launchedAt" DATETIME,
    "productSlug" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "UpcomingPhoneImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "phoneId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "colour" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "UpcomingPhoneImage_phoneId_fkey" FOREIGN KEY ("phoneId") REFERENCES "UpcomingPhone" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SiteSetting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "UpcomingPhone_slug_key" ON "UpcomingPhone"("slug");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UpcomingPhoneImage_phoneId_idx" ON "UpcomingPhoneImage"("phoneId");
