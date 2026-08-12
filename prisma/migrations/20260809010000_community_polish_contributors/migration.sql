-- Community polish: richer Scripture sharing, saved posts, repost thoughts,
-- optional public reading status, and Discover contributor permission.

CREATE TYPE "ContributorStatus" AS ENUM ('NOT_REQUESTED', 'PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "User"
  ADD COLUMN "contributorStatus" "ContributorStatus" NOT NULL DEFAULT 'NOT_REQUESTED',
  ADD COLUMN "contributorRequestedAt" TIMESTAMP(3),
  ADD COLUMN "contributorReviewedAt" TIMESTAMP(3);

ALTER TABLE "UserSettings"
  ADD COLUMN "showCurrentlyReading" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "CommunityPost"
  ADD COLUMN "scriptureText" TEXT;

ALTER TABLE "CommunityPostShare"
  ADD COLUMN "message" TEXT,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Prisma's @updatedAt manages this value in application writes. The temporary
-- default above exists only so any pre-existing share rows can be backfilled
-- safely while adding the NOT NULL column.
ALTER TABLE "CommunityPostShare"
  ALTER COLUMN "updatedAt" DROP DEFAULT;

CREATE TABLE "CommunityPostSave" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityPostSave_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommunityPostSave_userId_postId_key" ON "CommunityPostSave"("userId", "postId");
CREATE INDEX "CommunityPostSave_userId_createdAt_idx" ON "CommunityPostSave"("userId", "createdAt");
CREATE INDEX "CommunityPostSave_postId_idx" ON "CommunityPostSave"("postId");

ALTER TABLE "CommunityPostSave"
  ADD CONSTRAINT "CommunityPostSave_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "CommunityPostSave_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
