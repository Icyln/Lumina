-- Add one-level threaded replies.
ALTER TABLE "CommunityComment" ADD COLUMN "parentId" TEXT;

ALTER TABLE "CommunityComment"
ADD CONSTRAINT "CommunityComment_parentId_fkey"
FOREIGN KEY ("parentId") REFERENCES "CommunityComment"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "CommunityComment_parentId_status_createdAt_idx"
ON "CommunityComment"("parentId", "status", "createdAt");

-- Count unique people who shared each post, which prevents repeated clicks
-- from inflating public engagement totals.
CREATE TABLE "CommunityPostShare" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommunityPostShare_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommunityPostShare_userId_postId_key"
ON "CommunityPostShare"("userId", "postId");

CREATE INDEX "CommunityPostShare_postId_createdAt_idx"
ON "CommunityPostShare"("postId", "createdAt");

ALTER TABLE "CommunityPostShare"
ADD CONSTRAINT "CommunityPostShare_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CommunityPostShare"
ADD CONSTRAINT "CommunityPostShare_postId_fkey"
FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TYPE "NotificationType" ADD VALUE 'COMMUNITY_SHARE';

-- Existing photos used an owner-only URL. Give every stored avatar a stable,
-- user-scoped Community URL so it renders for other signed-in users.
UPDATE "User"
SET "avatarUrl" = '/api/profile/photo/' || "id"
WHERE "avatarUrl" = '/api/profile/photo';
