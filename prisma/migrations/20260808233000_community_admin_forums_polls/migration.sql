ALTER TYPE "CommunityPostType" ADD VALUE IF NOT EXISTS 'DISCUSSION';
ALTER TYPE "CommunityPostType" ADD VALUE IF NOT EXISTS 'ANNOUNCEMENT';
ALTER TYPE "CommunityPostType" ADD VALUE IF NOT EXISTS 'NOTICE';
ALTER TYPE "CommunityPostType" ADD VALUE IF NOT EXISTS 'INSIGHT';
ALTER TYPE "CommunityPostType" ADD VALUE IF NOT EXISTS 'POLL';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'COMMUNITY_ANNOUNCEMENT';

ALTER TABLE "CommunityPost"
  ADD COLUMN "title" TEXT,
  ADD COLUMN "isPinned" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "commentsLocked" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "publishedAt" TIMESTAMP(3),
  ADD COLUMN "forumCategoryId" TEXT;

CREATE TABLE "CommunityForumCategory" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommunityForumCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityPoll" (
  "id" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "endsAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityPoll_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityPollOption" (
  "id" TEXT NOT NULL,
  "pollId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "CommunityPollOption_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunityPollVote" (
  "id" TEXT NOT NULL,
  "pollId" TEXT NOT NULL,
  "optionId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityPollVote_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommunityForumCategory_slug_key" ON "CommunityForumCategory"("slug");
CREATE INDEX "CommunityForumCategory_isActive_sortOrder_idx" ON "CommunityForumCategory"("isActive", "sortOrder");
CREATE UNIQUE INDEX "CommunityPoll_postId_key" ON "CommunityPoll"("postId");
CREATE INDEX "CommunityPollOption_pollId_sortOrder_idx" ON "CommunityPollOption"("pollId", "sortOrder");
CREATE UNIQUE INDEX "CommunityPollVote_userId_pollId_key" ON "CommunityPollVote"("userId", "pollId");
CREATE INDEX "CommunityPollVote_pollId_optionId_idx" ON "CommunityPollVote"("pollId", "optionId");
CREATE INDEX "CommunityPost_forumCategoryId_status_createdAt_idx" ON "CommunityPost"("forumCategoryId", "status", "createdAt");
CREATE INDEX "CommunityPost_isPinned_publishedAt_idx" ON "CommunityPost"("isPinned", "publishedAt");

ALTER TABLE "CommunityPost" ADD CONSTRAINT "CommunityPost_forumCategoryId_fkey" FOREIGN KEY ("forumCategoryId") REFERENCES "CommunityForumCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CommunityPoll" ADD CONSTRAINT "CommunityPoll_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityPollOption" ADD CONSTRAINT "CommunityPollOption_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "CommunityPoll"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityPollVote" ADD CONSTRAINT "CommunityPollVote_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "CommunityPoll"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityPollVote" ADD CONSTRAINT "CommunityPollVote_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "CommunityPollOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommunityPollVote" ADD CONSTRAINT "CommunityPollVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "CommunityForumCategory" ("id", "slug", "name", "description", "sortOrder", "isActive", "updatedAt") VALUES
  ('forum_scripture', 'scripture-study', 'Scripture study', 'Ask questions and discuss passages with care.', 1, true, CURRENT_TIMESTAMP),
  ('forum_faith', 'faith-and-life', 'Faith and life', 'Talk about applying biblical wisdom in everyday life.', 2, true, CURRENT_TIMESTAMP),
  ('forum_practice', 'spiritual-practices', 'Spiritual practices', 'Discuss prayer, reflection, memory, and reading rhythms.', 3, true, CURRENT_TIMESTAMP),
  ('forum_questions', 'questions-and-context', 'Questions and context', 'Explore difficult words, history, culture, and interpretation.', 4, true, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
