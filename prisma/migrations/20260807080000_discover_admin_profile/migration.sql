CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "ResourceType" AS ENUM ('BOOK', 'PODCAST', 'SERMON', 'COURSE', 'ARTICLE', 'STUDY_GUIDE');
CREATE TYPE "ResourceDifficulty" AS ENUM ('ALL_LEVELS', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED');
CREATE TYPE "ResourceStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "CopyrightStatus" AS ENUM ('OWNED_OR_LICENSED', 'PUBLIC_DOMAIN', 'EXTERNAL_LINK_ONLY');

ALTER TABLE "User" ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'USER';
ALTER TABLE "User" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE "ProfilePhoto" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "storageName" TEXT NOT NULL,
  "bytes" BYTEA NOT NULL,
  "contentType" TEXT NOT NULL,
  "byteSize" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProfilePhoto_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ProfilePhoto_userId_key" ON "ProfilePhoto"("userId");
CREATE UNIQUE INDEX "ProfilePhoto_storageName_key" ON "ProfilePhoto"("storageName");

CREATE TABLE "ChristianResource" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "creator" TEXT NOT NULL,
  "type" "ResourceType" NOT NULL,
  "description" TEXT NOT NULL,
  "topic" TEXT NOT NULL,
  "difficulty" "ResourceDifficulty" NOT NULL DEFAULT 'ALL_LEVELS',
  "externalUrl" TEXT NOT NULL,
  "coverImage" BYTEA,
  "coverContentType" TEXT,
  "coverByteSize" INTEGER,
  "featured" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "status" "ResourceStatus" NOT NULL DEFAULT 'DRAFT',
  "copyrightStatus" "CopyrightStatus" NOT NULL,
  "copyrightNote" TEXT,
  "publishedAt" TIMESTAMP(3),
  "createdById" TEXT NOT NULL,
  "updatedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ChristianResource_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ChristianResource_slug_key" ON "ChristianResource"("slug");
CREATE INDEX "ChristianResource_status_featured_sortOrder_idx" ON "ChristianResource"("status", "featured", "sortOrder");
CREATE INDEX "ChristianResource_type_topic_idx" ON "ChristianResource"("type", "topic");
CREATE INDEX "ChristianResource_updatedAt_idx" ON "ChristianResource"("updatedAt");

CREATE TABLE "SavedResource" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "resourceId" TEXT NOT NULL,
  "savedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastOpenedAt" TIMESTAMP(3),
  CONSTRAINT "SavedResource_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SavedResource_userId_resourceId_key" ON "SavedResource"("userId", "resourceId");
CREATE INDEX "SavedResource_userId_savedAt_idx" ON "SavedResource"("userId", "savedAt");

ALTER TABLE "ProfilePhoto" ADD CONSTRAINT "ProfilePhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChristianResource" ADD CONSTRAINT "ChristianResource_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ChristianResource" ADD CONSTRAINT "ChristianResource_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SavedResource" ADD CONSTRAINT "SavedResource_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedResource" ADD CONSTRAINT "SavedResource_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "ChristianResource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
