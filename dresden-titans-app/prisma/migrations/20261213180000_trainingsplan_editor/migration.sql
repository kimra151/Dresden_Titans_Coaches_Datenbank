-- 18:00 stand bisher fest im Editor, bestehende Pläne behalten damit ihre Uhrzeiten
ALTER TABLE "PracticePlan" ADD COLUMN     "notes" TEXT,
ADD COLUMN     "startTime" TEXT NOT NULL DEFAULT '18:00';
