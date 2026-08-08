ALTER TYPE "ResourceType" ADD VALUE IF NOT EXISTS 'VIDEO';

CREATE TYPE "ResourceSource" AS ENUM ('BIBLEPROJECT', 'GLORY_TO_GOD', 'OTHER');

ALTER TABLE "ChristianResource"
  ADD COLUMN "source" "ResourceSource" NOT NULL DEFAULT 'OTHER',
  ADD COLUMN "sourcePageUrl" TEXT,
  ADD COLUMN "thumbnailUrl" TEXT,
  ADD COLUMN "seriesTitle" TEXT,
  ADD COLUMN "sequenceNumber" INTEGER,
  ADD COLUMN "durationMinutes" INTEGER,
  ADD COLUMN "readingMinutes" INTEGER,
  ADD COLUMN "pageCount" INTEGER;

ALTER TABLE "SavedResource" ADD COLUMN "completedAt" TIMESTAMP(3);

CREATE INDEX "ChristianResource_source_type_idx" ON "ChristianResource"("source", "type");
CREATE INDEX "ChristianResource_seriesTitle_sequenceNumber_idx" ON "ChristianResource"("seriesTitle", "sequenceNumber");

UPDATE "UserSettings" SET "theme" = 'DARK' WHERE "theme" = 'SYSTEM';
ALTER TABLE "UserSettings" ALTER COLUMN "theme" SET DEFAULT 'DARK';
