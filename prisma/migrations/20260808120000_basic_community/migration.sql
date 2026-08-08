ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'COMMUNITY_COMMENT';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'COMMUNITY_REACTION';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'COMMUNITY_FOLLOW';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'COMMUNITY_MODERATION';

CREATE TYPE "CommunityStatus" AS ENUM ('ACTIVE', 'WARNED', 'SUSPENDED', 'BANNED');
CREATE TYPE "CommunityContentStatus" AS ENUM ('VISIBLE', 'UNDER_REVIEW', 'HIDDEN', 'REMOVED');
CREATE TYPE "CommunityReactionType" AS ENUM ('HELPFUL', 'AMEN', 'THOUGHTFUL');
CREATE TYPE "CommunityReportReason" AS ENUM ('HARASSMENT', 'HATE_OR_ABUSE', 'SPAM', 'MISINFORMATION', 'PERSONAL_INFORMATION', 'OFF_TOPIC', 'OTHER');
CREATE TYPE "CommunityReportStatus" AS ENUM ('OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED');
CREATE TYPE "CommunityModerationActionType" AS ENUM ('HIDE_CONTENT', 'REMOVE_CONTENT', 'RESTORE_CONTENT', 'WARN_USER', 'SUSPEND_USER', 'BAN_USER', 'RESTORE_USER');
CREATE TYPE "CommunityAppealStatus" AS ENUM ('OPEN', 'APPROVED', 'DENIED');

ALTER TABLE "User"
  ADD COLUMN "communityStatus" "CommunityStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "communitySuspendedUntil" TIMESTAMP(3),
  ADD COLUMN "communityGuidelinesAcceptedAt" TIMESTAMP(3);

CREATE TABLE "CommunityPost" (
  "id" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "scriptureReference" TEXT,
  "status" "CommunityContentStatus" NOT NULL DEFAULT 'VISIBLE',
  "editedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommunityPost_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityComment" (
  "id" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "status" "CommunityContentStatus" NOT NULL DEFAULT 'VISIBLE',
  "editedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommunityComment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityPostReaction" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "reaction" "CommunityReactionType" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityPostReaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityCommentReaction" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "commentId" TEXT NOT NULL,
  "reaction" "CommunityReactionType" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityCommentReaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityFollow" (
  "id" TEXT NOT NULL,
  "followerId" TEXT NOT NULL,
  "followingId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityFollow_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityBlock" (
  "id" TEXT NOT NULL,
  "blockerId" TEXT NOT NULL,
  "blockedId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityBlock_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityReport" (
  "id" TEXT NOT NULL,
  "reporterId" TEXT NOT NULL,
  "postId" TEXT,
  "commentId" TEXT,
  "reason" "CommunityReportReason" NOT NULL,
  "details" TEXT,
  "automated" BOOLEAN NOT NULL DEFAULT false,
  "status" "CommunityReportStatus" NOT NULL DEFAULT 'OPEN',
  "resolutionNote" TEXT,
  "resolvedById" TEXT,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityReport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityModerationAction" (
  "id" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "targetUserId" TEXT NOT NULL,
  "postId" TEXT,
  "commentId" TEXT,
  "reportId" TEXT,
  "action" "CommunityModerationActionType" NOT NULL,
  "reason" TEXT NOT NULL,
  "durationDays" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityModerationAction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityAppeal" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "actionId" TEXT,
  "message" TEXT NOT NULL,
  "status" "CommunityAppealStatus" NOT NULL DEFAULT 'OPEN',
  "resolutionNote" TEXT,
  "resolvedById" TEXT,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityAppeal_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommunityPostReaction_userId_postId_key" ON "CommunityPostReaction"("userId", "postId");
CREATE UNIQUE INDEX "CommunityCommentReaction_userId_commentId_key" ON "CommunityCommentReaction"("userId", "commentId");
CREATE UNIQUE INDEX "CommunityFollow_followerId_followingId_key" ON "CommunityFollow"("followerId", "followingId");
CREATE UNIQUE INDEX "CommunityBlock_blockerId_blockedId_key" ON "CommunityBlock"("blockerId", "blockedId");
CREATE INDEX "CommunityPost_status_createdAt_idx" ON "CommunityPost"("status", "createdAt");
CREATE INDEX "CommunityPost_authorId_createdAt_idx" ON "CommunityPost"("authorId", "createdAt");
CREATE INDEX "CommunityComment_postId_status_createdAt_idx" ON "CommunityComment"("postId", "status", "createdAt");
CREATE INDEX "CommunityComment_authorId_createdAt_idx" ON "CommunityComment"("authorId", "createdAt");
CREATE INDEX "CommunityPostReaction_postId_reaction_idx" ON "CommunityPostReaction"("postId", "reaction");
CREATE INDEX "CommunityCommentReaction_commentId_reaction_idx" ON "CommunityCommentReaction"("commentId", "reaction");
CREATE INDEX "CommunityFollow_followingId_createdAt_idx" ON "CommunityFollow"("followingId", "createdAt");
CREATE INDEX "CommunityBlock_blockedId_idx" ON "CommunityBlock"("blockedId");
CREATE INDEX "CommunityReport_status_createdAt_idx" ON "CommunityReport"("status", "createdAt");
CREATE INDEX "CommunityReport_reporterId_createdAt_idx" ON "CommunityReport"("reporterId", "createdAt");
CREATE INDEX "CommunityReport_postId_idx" ON "CommunityReport"("postId");
CREATE INDEX "CommunityReport_commentId_idx" ON "CommunityReport"("commentId");
CREATE INDEX "CommunityModerationAction_targetUserId_createdAt_idx" ON "CommunityModerationAction"("targetUserId", "createdAt");
CREATE INDEX "CommunityModerationAction_adminId_createdAt_idx" ON "CommunityModerationAction"("adminId", "createdAt");
CREATE INDEX "CommunityAppeal_status_createdAt_idx" ON "CommunityAppeal"("status", "createdAt");
CREATE INDEX "CommunityAppeal_userId_createdAt_idx" ON "CommunityAppeal"("userId", "createdAt");

ALTER TABLE "CommunityPost" ADD CONSTRAINT "CommunityPost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityComment" ADD CONSTRAINT "CommunityComment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityComment" ADD CONSTRAINT "CommunityComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityPostReaction" ADD CONSTRAINT "CommunityPostReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityPostReaction" ADD CONSTRAINT "CommunityPostReaction_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityCommentReaction" ADD CONSTRAINT "CommunityCommentReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityCommentReaction" ADD CONSTRAINT "CommunityCommentReaction_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "CommunityComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityFollow" ADD CONSTRAINT "CommunityFollow_followerId_fkey" FOREIGN KEY ("followerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityFollow" ADD CONSTRAINT "CommunityFollow_followingId_fkey" FOREIGN KEY ("followingId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityBlock" ADD CONSTRAINT "CommunityBlock_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityBlock" ADD CONSTRAINT "CommunityBlock_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "CommunityComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CommunityModerationAction" ADD CONSTRAINT "CommunityModerationAction_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommunityModerationAction" ADD CONSTRAINT "CommunityModerationAction_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityModerationAction" ADD CONSTRAINT "CommunityModerationAction_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CommunityModerationAction" ADD CONSTRAINT "CommunityModerationAction_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "CommunityComment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CommunityModerationAction" ADD CONSTRAINT "CommunityModerationAction_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "CommunityReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CommunityAppeal" ADD CONSTRAINT "CommunityAppeal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityAppeal" ADD CONSTRAINT "CommunityAppeal_actionId_fkey" FOREIGN KEY ("actionId") REFERENCES "CommunityModerationAction"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CommunityAppeal" ADD CONSTRAINT "CommunityAppeal_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
