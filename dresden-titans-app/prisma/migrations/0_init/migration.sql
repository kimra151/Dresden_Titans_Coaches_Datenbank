-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('SHOOTING', 'FINISHING', 'BALLHANDLING', 'DEFENSE', 'ATHLETICS', 'TEAM_OFFENSE', 'TEAM_DEFENSE');

-- CreateEnum
CREATE TYPE "Level" AS ENUM ('U10_U12', 'U13_U14', 'JBBL', 'NBBL', 'PRO', 'ALL');

-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PRIVATE', 'TEAM', 'PUBLIC');

-- CreateEnum
CREATE TYPE "DrillStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'REVISION_REQUESTED');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'BANNED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "clerkId" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "avatar" TEXT,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Drill" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" "Category" NOT NULL,
    "level" "Level" NOT NULL,
    "status" "DrillStatus" NOT NULL DEFAULT 'PENDING',
    "views" INTEGER NOT NULL DEFAULT 0,
    "adminNotes" TEXT,
    "adminComment" TEXT,
    "deletedAt" TIMESTAMP(3),
    "subcategories" TEXT[],
    "duration" INTEGER NOT NULL,
    "players" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "videoUrl" TEXT NOT NULL,
    "posterImage" TEXT,
    "execution" TEXT[],
    "keyPoints" TEXT[],
    "constraints" TEXT,
    "mistakeError" TEXT,
    "mistakeFix" TEXT,
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Drill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Playlist" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "visibility" "Visibility" NOT NULL DEFAULT 'PRIVATE',
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Playlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlaylistDrill" (
    "playlistId" TEXT NOT NULL,
    "drillId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlaylistDrill_pkey" PRIMARY KEY ("playlistId","drillId")
);

-- CreateTable
CREATE TABLE "PracticePlan" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "team" TEXT,
    "date" TIMESTAMP(3),
    "playerCount" TEXT,
    "courtCount" TEXT,
    "duration" TEXT,
    "theme" TEXT,
    "preWorkout" TEXT,
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PracticePlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticePlanItem" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "drillId" TEXT,
    "customTitle" TEXT,
    "customSetup" TEXT,
    "customCues" TEXT,
    "customPurpose" TEXT,
    "customConstraints" TEXT,
    "duration" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "PracticePlanItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DrillView" (
    "id" TEXT NOT NULL,
    "drillId" TEXT NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DrillView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemSetting" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "maintenanceMode" BOOLEAN NOT NULL DEFAULT false,
    "announcementText" TEXT,
    "announcementActive" BOOLEAN NOT NULL DEFAULT false,
    "maxUploadSizeMB" INTEGER NOT NULL DEFAULT 500,
    "allowedUploadFormats" TEXT[] DEFAULT ARRAY['video/mp4', 'video/quicktime', 'video/webm']::TEXT[],
    "emailTemplateApproved" TEXT NOT NULL DEFAULT 'Hallo {{name}}, dein Drill ''{{title}}'' wurde freigegeben!',
    "emailTemplateRejected" TEXT NOT NULL DEFAULT 'Hallo {{name}}, dein Drill ''{{title}}'' wurde abgelehnt. Grund: {{comment}}',
    "emailTemplateInvite" TEXT NOT NULL DEFAULT 'Hallo, du wurdest als {{role}} für die Dresden Titans eingeladen. Klicke hier: {{link}}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CategoryConfig" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CategoryConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_clerkId_key" ON "User"("clerkId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Drill_category_idx" ON "Drill"("category");

-- CreateIndex
CREATE INDEX "Drill_level_idx" ON "Drill"("level");

-- CreateIndex
CREATE INDEX "Drill_authorId_idx" ON "Drill"("authorId");

-- CreateIndex
CREATE INDEX "Drill_createdAt_idx" ON "Drill"("createdAt");

-- CreateIndex
CREATE INDEX "Drill_subcategories_idx" ON "Drill" USING GIN ("subcategories");

-- CreateIndex
CREATE INDEX "Drill_category_deletedAt_idx" ON "Drill"("category", "deletedAt");

-- CreateIndex
CREATE INDEX "Drill_status_deletedAt_idx" ON "Drill"("status", "deletedAt");

-- CreateIndex
CREATE INDEX "Playlist_authorId_idx" ON "Playlist"("authorId");

-- CreateIndex
CREATE INDEX "PlaylistDrill_playlistId_order_idx" ON "PlaylistDrill"("playlistId", "order");

-- CreateIndex
CREATE INDEX "PracticePlan_authorId_idx" ON "PracticePlan"("authorId");

-- CreateIndex
CREATE INDEX "PracticePlanItem_planId_order_idx" ON "PracticePlanItem"("planId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "CategoryConfig_key_key" ON "CategoryConfig"("key");

-- AddForeignKey
ALTER TABLE "Drill" ADD CONSTRAINT "Drill_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Playlist" ADD CONSTRAINT "Playlist_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlaylistDrill" ADD CONSTRAINT "PlaylistDrill_playlistId_fkey" FOREIGN KEY ("playlistId") REFERENCES "Playlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlaylistDrill" ADD CONSTRAINT "PlaylistDrill_drillId_fkey" FOREIGN KEY ("drillId") REFERENCES "Drill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticePlan" ADD CONSTRAINT "PracticePlan_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticePlanItem" ADD CONSTRAINT "PracticePlanItem_planId_fkey" FOREIGN KEY ("planId") REFERENCES "PracticePlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticePlanItem" ADD CONSTRAINT "PracticePlanItem_drillId_fkey" FOREIGN KEY ("drillId") REFERENCES "Drill"("id") ON DELETE SET NULL ON UPDATE CASCADE;
