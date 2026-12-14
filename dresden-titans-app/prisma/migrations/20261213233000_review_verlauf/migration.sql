-- CreateTable
CREATE TABLE "DrillReview" (
    "id" TEXT NOT NULL,
    "drillId" TEXT NOT NULL,
    "authorId" TEXT,
    "status" "DrillStatus",
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DrillReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DrillReview_drillId_createdAt_idx" ON "DrillReview"("drillId", "createdAt");

-- CreateIndex
CREATE INDEX "DrillReview_authorId_idx" ON "DrillReview"("authorId");

-- AddForeignKey
ALTER TABLE "DrillReview" ADD CONSTRAINT "DrillReview_drillId_fkey" FOREIGN KEY ("drillId") REFERENCES "Drill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrillReview" ADD CONSTRAINT "DrillReview_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Bisherige Notizen in den Verlauf übernehmen. Wer sie geschrieben hat, ist nicht gespeichert.
INSERT INTO "DrillReview" ("id", "drillId", "comment", "createdAt")
SELECT gen_random_uuid()::text, "id", "adminNotes", "updatedAt" FROM "Drill" WHERE trim("adminNotes") <> '';

-- AlterTable
ALTER TABLE "Drill" DROP COLUMN "adminNotes";

-- AlterTable
ALTER TABLE "SystemSetting" ADD COLUMN "emailTemplateRevision" TEXT NOT NULL DEFAULT 'Hallo {{name}}, bitte überarbeite deinen Drill ''{{title}}''. Das soll sich ändern: {{comment}}';
