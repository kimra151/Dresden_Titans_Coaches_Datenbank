-- CreateEnum
CREATE TYPE "ResourceKind" AS ENUM ('TOOL', 'VIDEO', 'PAPER', 'BOOK', 'CLINIC');

-- CreateEnum
CREATE TYPE "ResourceCategory" AS ENUM ('CLUB', 'TACTICS', 'LEARNING', 'ATHLETICS', 'MENTAL');

-- CreateTable
CREATE TABLE "Resource" (
    "id" TEXT NOT NULL,
    "kind" "ResourceKind" NOT NULL,
    "category" "ResourceCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "source" TEXT,
    "duration" INTEGER,
    "url" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceSeen" (
    "userId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResourceSeen_pkey" PRIMARY KEY ("userId","resourceId")
);

-- CreateIndex
CREATE INDEX "Resource_kind_createdAt_idx" ON "Resource"("kind", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "ResourceSeen_resourceId_idx" ON "ResourceSeen"("resourceId");

-- AddForeignKey
ALTER TABLE "ResourceSeen" ADD CONSTRAINT "ResourceSeen_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceSeen" ADD CONSTRAINT "ResourceSeen_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

