-- Portfolio hardening: externalize media, protect demo accounts, and persist rate limits.
ALTER TABLE "User" ADD COLUMN "isDemo" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "CommunityMedia" DROP COLUMN "bytes";
ALTER TABLE "ProfilePhoto" DROP COLUMN "bytes";

ALTER TABLE "ChristianResource" DROP COLUMN "coverImage";
ALTER TABLE "ChristianResource" ADD COLUMN "coverStorageName" TEXT;
CREATE UNIQUE INDEX "ChristianResource_coverStorageName_key" ON "ChristianResource"("coverStorageName");

CREATE TABLE "RateLimitBucket" (
  "key" TEXT NOT NULL,
  "windowStart" TIMESTAMP(3) NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 1,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("key", "windowStart")
);
CREATE INDEX "RateLimitBucket_expiresAt_idx" ON "RateLimitBucket"("expiresAt");
