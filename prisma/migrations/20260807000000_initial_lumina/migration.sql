-- Lumina initial PostgreSQL schema.
CREATE TYPE "Theme" AS ENUM ('SYSTEM', 'LIGHT', 'DARK');
CREATE TYPE "LineWidth" AS ENUM ('NARROW', 'COMFORTABLE', 'WIDE');
CREATE TYPE "HighlightColor" AS ENUM ('GOLD', 'GREEN', 'BLUE', 'CLAY', 'PURPLE', 'GRAY');
CREATE TYPE "JournalEntryType" AS ENUM ('REFLECTION', 'READING_NOTE', 'PRAYER', 'GRATITUDE', 'SERMON', 'CUSTOM');
CREATE TYPE "MemoryStatus" AS ENUM ('LEARNING', 'REVIEWING', 'REMEMBERED');
CREATE TYPE "PlanStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED');
CREATE TYPE "GoalType" AS ENUM ('READING_DAYS', 'CHAPTERS', 'BOOK', 'MINUTES', 'MEMORY_REVIEWS');
CREATE TYPE "NotificationType" AS ENUM ('DAILY_VERSE', 'READING_REMINDER', 'FIGURE_OPENED', 'READING_MILESTONE', 'WEEKLY_REVIEW', 'PLAN_UPDATE', 'WELCOME');
CREATE TYPE "UnlockType" AS ENUM ('TOTAL_READING_DAYS', 'CHAPTERS_COMPLETED', 'READING_DAYS_IN_WEEK', 'READING_SESSIONS', 'BOOKS_COMPLETED', 'BOOKS_EXPLORED', 'RETURN_AFTER_BREAK', 'PLAN_DAYS_COMPLETED', 'NOTES_CREATED', 'VERSES_REMEMBERED');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "bio" TEXT,
  "favoriteVerse" TEXT,
  "avatarUrl" TEXT,
  "lastReadBook" TEXT,
  "lastReadChapter" INTEGER,
  "lastReadVerse" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "UserSettings" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "dailyVerseNotices" BOOLEAN NOT NULL DEFAULT true,
  "readingReminders" BOOLEAN NOT NULL DEFAULT true,
  "figureNotices" BOOLEAN NOT NULL DEFAULT true,
  "milestoneNotices" BOOLEAN NOT NULL DEFAULT true,
  "weeklyReview" BOOLEAN NOT NULL DEFAULT true,
  "theme" "Theme" NOT NULL DEFAULT 'SYSTEM',
  "fontSize" INTEGER NOT NULL DEFAULT 19,
  "lineWidth" "LineWidth" NOT NULL DEFAULT 'COMFORTABLE',
  "showVerseNumbers" BOOLEAN NOT NULL DEFAULT true,
  "weeklyReadingGoal" INTEGER NOT NULL DEFAULT 5,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "UserSettings_userId_key" ON "UserSettings"("userId");

CREATE TABLE "Streak" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "current" INTEGER NOT NULL DEFAULT 0,
  "longest" INTEGER NOT NULL DEFAULT 0,
  "totalReadingDays" INTEGER NOT NULL DEFAULT 0,
  "lastReadAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Streak_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Streak_userId_key" ON "Streak"("userId");

CREATE TABLE "ReadingProgress" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "book" TEXT NOT NULL,
  "chapter" INTEGER NOT NULL,
  "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReadingProgress_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ReadingProgress_userId_book_chapter_key" ON "ReadingProgress"("userId", "book", "chapter");
CREATE INDEX "ReadingProgress_userId_completedAt_idx" ON "ReadingProgress"("userId", "completedAt");

CREATE TABLE "ReadingSession" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "book" TEXT NOT NULL,
  "chapter" INTEGER NOT NULL,
  "lastVerse" INTEGER,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "endedAt" TIMESTAMP(3),
  "durationSeconds" INTEGER NOT NULL DEFAULT 0,
  "completed" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "ReadingSession_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ReadingSession_userId_startedAt_idx" ON "ReadingSession"("userId", "startedAt");

CREATE TABLE "Highlight" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "book" TEXT NOT NULL,
  "chapter" INTEGER NOT NULL,
  "verse" INTEGER NOT NULL,
  "text" TEXT NOT NULL,
  "color" "HighlightColor" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Highlight_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Highlight_userId_book_chapter_verse_key" ON "Highlight"("userId", "book", "chapter", "verse");
CREATE INDEX "Highlight_userId_createdAt_idx" ON "Highlight"("userId", "createdAt");

CREATE TABLE "Bookmark" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "book" TEXT NOT NULL,
  "chapter" INTEGER NOT NULL,
  "verse" INTEGER NOT NULL,
  "text" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Bookmark_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Bookmark_userId_book_chapter_verse_key" ON "Bookmark"("userId", "book", "chapter", "verse");
CREATE INDEX "Bookmark_userId_createdAt_idx" ON "Bookmark"("userId", "createdAt");

CREATE TABLE "VerseNote" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "book" TEXT NOT NULL,
  "chapter" INTEGER NOT NULL,
  "verse" INTEGER,
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "favorite" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VerseNote_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "VerseNote_userId_updatedAt_idx" ON "VerseNote"("userId", "updatedAt");

CREATE TABLE "JournalEntry" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" "JournalEntryType" NOT NULL,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "scriptureReference" TEXT,
  "favorite" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "JournalEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "JournalEntry_userId_updatedAt_idx" ON "JournalEntry"("userId", "updatedAt");

CREATE TABLE "MemoryVerse" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "book" TEXT NOT NULL,
  "chapter" INTEGER NOT NULL,
  "verse" INTEGER NOT NULL,
  "status" "MemoryStatus" NOT NULL DEFAULT 'LEARNING',
  "nextReviewAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "intervalDays" INTEGER NOT NULL DEFAULT 1,
  "successfulReviews" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MemoryVerse_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MemoryVerse_userId_book_chapter_verse_key" ON "MemoryVerse"("userId", "book", "chapter", "verse");
CREATE INDEX "MemoryVerse_userId_nextReviewAt_idx" ON "MemoryVerse"("userId", "nextReviewAt");

CREATE TABLE "ReadingPlan" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "durationDays" INTEGER NOT NULL,
  "estimatedMinutes" INTEGER NOT NULL,
  "category" TEXT NOT NULL,
  "coverFigureSlug" TEXT,
  "isCustom" BOOLEAN NOT NULL DEFAULT false,
  "ownerId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ReadingPlan_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ReadingPlan_slug_key" ON "ReadingPlan"("slug");
CREATE INDEX "ReadingPlan_ownerId_idx" ON "ReadingPlan"("ownerId");

CREATE TABLE "ReadingPlanDay" (
  "id" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "dayNumber" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "book" TEXT NOT NULL,
  "chapterStart" INTEGER NOT NULL,
  "chapterEnd" INTEGER NOT NULL,
  "reflectionPrompt" TEXT,
  CONSTRAINT "ReadingPlanDay_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ReadingPlanDay_planId_dayNumber_key" ON "ReadingPlanDay"("planId", "dayNumber");

CREATE TABLE "UserPlan" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "targetDate" TIMESTAMP(3) NOT NULL,
  "status" "PlanStatus" NOT NULL DEFAULT 'ACTIVE',
  "currentDay" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "UserPlan_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "UserPlan_userId_planId_key" ON "UserPlan"("userId", "planId");
CREATE INDEX "UserPlan_userId_status_idx" ON "UserPlan"("userId", "status");

CREATE TABLE "UserPlanDay" (
  "id" TEXT NOT NULL,
  "userPlanId" TEXT NOT NULL,
  "planDayId" TEXT NOT NULL,
  "completedAt" TIMESTAMP(3),
  "reflectedAt" TIMESTAMP(3),
  CONSTRAINT "UserPlanDay_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "UserPlanDay_userPlanId_planDayId_key" ON "UserPlanDay"("userPlanId", "planDayId");

CREATE TABLE "ReadingGoal" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" "GoalType" NOT NULL,
  "label" TEXT NOT NULL,
  "target" INTEGER NOT NULL,
  "current" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ReadingGoal_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ReadingGoal_userId_active_idx" ON "ReadingGoal"("userId", "active");

CREATE TABLE "Notification" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" "NotificationType" NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "href" TEXT,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

CREATE TABLE "BiblicalFigure" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "relatedPassage" TEXT NOT NULL,
  "characterQuality" TEXT NOT NULL,
  "imagePath" TEXT NOT NULL,
  "accentColor" TEXT NOT NULL,
  "unlockType" "UnlockType" NOT NULL,
  "unlockRequirement" INTEGER NOT NULL,
  "unlockLabel" TEXT NOT NULL,
  "displayOrder" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BiblicalFigure_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BiblicalFigure_name_key" ON "BiblicalFigure"("name");
CREATE UNIQUE INDEX "BiblicalFigure_slug_key" ON "BiblicalFigure"("slug");
CREATE UNIQUE INDEX "BiblicalFigure_displayOrder_key" ON "BiblicalFigure"("displayOrder");

CREATE TABLE "UserUnlockedFigure" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "figureId" TEXT NOT NULL,
  "unlockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "isDisplayed" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "UserUnlockedFigure_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "UserUnlockedFigure_userId_figureId_key" ON "UserUnlockedFigure"("userId", "figureId");
CREATE INDEX "UserUnlockedFigure_userId_isDisplayed_idx" ON "UserUnlockedFigure"("userId", "isDisplayed");

CREATE TABLE "BibleChapter" (
  "id" TEXT NOT NULL,
  "translation" TEXT NOT NULL DEFAULT 'WEB',
  "book" TEXT NOT NULL,
  "chapter" INTEGER NOT NULL,
  "verses" JSONB NOT NULL,
  "source" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BibleChapter_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BibleChapter_translation_book_chapter_key" ON "BibleChapter"("translation", "book", "chapter");

ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Streak" ADD CONSTRAINT "Streak_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReadingProgress" ADD CONSTRAINT "ReadingProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReadingSession" ADD CONSTRAINT "ReadingSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Highlight" ADD CONSTRAINT "Highlight_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VerseNote" ADD CONSTRAINT "VerseNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MemoryVerse" ADD CONSTRAINT "MemoryVerse_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReadingPlan" ADD CONSTRAINT "ReadingPlan_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReadingPlanDay" ADD CONSTRAINT "ReadingPlanDay_planId_fkey" FOREIGN KEY ("planId") REFERENCES "ReadingPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPlan" ADD CONSTRAINT "UserPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPlan" ADD CONSTRAINT "UserPlan_planId_fkey" FOREIGN KEY ("planId") REFERENCES "ReadingPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPlanDay" ADD CONSTRAINT "UserPlanDay_userPlanId_fkey" FOREIGN KEY ("userPlanId") REFERENCES "UserPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPlanDay" ADD CONSTRAINT "UserPlanDay_planDayId_fkey" FOREIGN KEY ("planDayId") REFERENCES "ReadingPlanDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReadingGoal" ADD CONSTRAINT "ReadingGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserUnlockedFigure" ADD CONSTRAINT "UserUnlockedFigure_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserUnlockedFigure" ADD CONSTRAINT "UserUnlockedFigure_figureId_fkey" FOREIGN KEY ("figureId") REFERENCES "BiblicalFigure"("id") ON DELETE CASCADE ON UPDATE CASCADE;
