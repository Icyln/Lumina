ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'COMMUNITY_MESSAGE';
ALTER TYPE "CommunityReactionType" ADD VALUE IF NOT EXISTS 'HEART';

CREATE TYPE "CommunityPostType" AS ENUM ('REFLECTION', 'PRAYER');
CREATE TYPE "CommunityVisibility" AS ENUM ('PUBLIC', 'FOLLOWERS', 'PRIVATE');
CREATE TYPE "CommunityMediaKind" AS ENUM ('IMAGE', 'VIDEO');

ALTER TABLE "CommunityPost"
  ADD COLUMN "type" "CommunityPostType" NOT NULL DEFAULT 'REFLECTION',
  ADD COLUMN "visibility" "CommunityVisibility" NOT NULL DEFAULT 'PUBLIC';

-- Media and private messaging materially expand the rules, so existing users consent again.
UPDATE "User" SET "communityGuidelinesAcceptedAt" = NULL WHERE "communityGuidelinesAcceptedAt" IS NOT NULL;

CREATE TABLE "CommunityMedia" (
  "id" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "kind" "CommunityMediaKind" NOT NULL,
  "storageName" TEXT NOT NULL,
  "contentType" TEXT NOT NULL,
  "bytes" BYTEA NOT NULL,
  "byteSize" INTEGER NOT NULL,
  "width" INTEGER,
  "height" INTEGER,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityMedia_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityConversation" (
  "id" TEXT NOT NULL,
  "userOneId" TEXT NOT NULL,
  "userTwoId" TEXT NOT NULL,
  "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommunityConversation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommunityConversation_distinct_users" CHECK ("userOneId" < "userTwoId")
);

CREATE TABLE "CommunityMessage" (
  "id" TEXT NOT NULL,
  "conversationId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "status" "CommunityContentStatus" NOT NULL DEFAULT 'VISIBLE',
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityMessage_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "CommunityReport" ADD COLUMN "messageId" TEXT;
ALTER TABLE "CommunityModerationAction" ADD COLUMN "messageId" TEXT;

CREATE UNIQUE INDEX "CommunityMedia_storageName_key" ON "CommunityMedia"("storageName");
CREATE INDEX "CommunityMedia_postId_sortOrder_idx" ON "CommunityMedia"("postId", "sortOrder");
CREATE UNIQUE INDEX "CommunityConversation_userOneId_userTwoId_key" ON "CommunityConversation"("userOneId", "userTwoId");
CREATE INDEX "CommunityConversation_userOneId_lastMessageAt_idx" ON "CommunityConversation"("userOneId", "lastMessageAt");
CREATE INDEX "CommunityConversation_userTwoId_lastMessageAt_idx" ON "CommunityConversation"("userTwoId", "lastMessageAt");
CREATE INDEX "CommunityMessage_conversationId_createdAt_idx" ON "CommunityMessage"("conversationId", "createdAt");
CREATE INDEX "CommunityMessage_senderId_createdAt_idx" ON "CommunityMessage"("senderId", "createdAt");
CREATE INDEX "CommunityReport_messageId_idx" ON "CommunityReport"("messageId");
CREATE INDEX "CommunityPost_status_visibility_createdAt_idx" ON "CommunityPost"("status", "visibility", "createdAt");
CREATE INDEX "CommunityPost_type_createdAt_idx" ON "CommunityPost"("type", "createdAt");
DROP INDEX IF EXISTS "CommunityPost_status_createdAt_idx";

ALTER TABLE "CommunityMedia" ADD CONSTRAINT "CommunityMedia_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityConversation" ADD CONSTRAINT "CommunityConversation_userOneId_fkey" FOREIGN KEY ("userOneId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityConversation" ADD CONSTRAINT "CommunityConversation_userTwoId_fkey" FOREIGN KEY ("userTwoId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityMessage" ADD CONSTRAINT "CommunityMessage_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "CommunityConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityMessage" ADD CONSTRAINT "CommunityMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "CommunityMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityModerationAction" ADD CONSTRAINT "CommunityModerationAction_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "CommunityMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
