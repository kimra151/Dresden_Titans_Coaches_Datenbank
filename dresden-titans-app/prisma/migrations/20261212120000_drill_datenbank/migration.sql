-- Für die Trigram-Indizes der Suche (Prisma legt Extensions nicht selbst an)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- AlterEnum
ALTER TYPE "DrillStatus" ADD VALUE 'DRAFT';

-- DropIndex
DROP INDEX "Drill_category_idx";

-- DropIndex
DROP INDEX "Drill_status_deletedAt_idx";

-- CreateTable
CREATE TABLE "Mistake" (
    "id" TEXT NOT NULL,
    "drillId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT NOT NULL,
    "fix" TEXT,

    CONSTRAINT "Mistake_pkey" PRIMARY KEY ("id")
);

-- Bestehende Fehlertexte übernehmen, bevor die alten Spalten wegfallen
INSERT INTO "Mistake" ("id", "drillId", "error", "fix")
SELECT gen_random_uuid()::text, "id", COALESCE("mistakeError", ''), "mistakeFix"
FROM "Drill"
WHERE "mistakeError" IS NOT NULL OR "mistakeFix" IS NOT NULL;

-- AlterTable
ALTER TABLE "Drill" DROP COLUMN "mistakeError",
DROP COLUMN "mistakeFix",
ADD COLUMN     "description" TEXT;

-- CreateTable
CREATE TABLE "Tag" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DrillTag" (
    "drillId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "DrillTag_pkey" PRIMARY KEY ("drillId","tagId")
);

-- CreateIndex
CREATE INDEX "Mistake_drillId_order_idx" ON "Mistake"("drillId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_name_key" ON "Tag"("name");

-- CreateIndex
CREATE INDEX "DrillTag_tagId_idx" ON "DrillTag"("tagId");

-- CreateIndex
CREATE INDEX "Drill_status_deletedAt_createdAt_idx" ON "Drill"("status", "deletedAt", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Drill_title_idx" ON "Drill" USING GIN ("title" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "Drill_objective_idx" ON "Drill" USING GIN ("objective" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "Drill_description_idx" ON "Drill" USING GIN ("description" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "DrillView_drillId_createdAt_idx" ON "DrillView"("drillId", "createdAt");

-- CreateIndex
CREATE INDEX "DrillView_userId_idx" ON "DrillView"("userId");

-- CreateIndex
CREATE INDEX "DrillView_createdAt_idx" ON "DrillView"("createdAt");

-- AddForeignKey
ALTER TABLE "Mistake" ADD CONSTRAINT "Mistake_drillId_fkey" FOREIGN KEY ("drillId") REFERENCES "Drill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrillTag" ADD CONSTRAINT "DrillTag_drillId_fkey" FOREIGN KEY ("drillId") REFERENCES "Drill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrillTag" ADD CONSTRAINT "DrillTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrillView" ADD CONSTRAINT "DrillView_drillId_fkey" FOREIGN KEY ("drillId") REFERENCES "Drill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrillView" ADD CONSTRAINT "DrillView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
