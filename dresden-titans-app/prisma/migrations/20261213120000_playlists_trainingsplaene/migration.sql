-- Minuten als Zahl statt Text. Übernommen wird die erste Zahl ("10 Min" und "10-15" werden 10),
-- ohne brauchbare Zahl gelten 10 Minuten, der Standardwert neuer Einträge.
ALTER TABLE "PracticePlanItem"
ALTER COLUMN "duration" TYPE INTEGER
USING COALESCE(NULLIF(substring("duration" from '\d{1,6}')::integer, 0), 10);

-- Diese Spalten hat die App nie gelesen oder geschrieben
ALTER TABLE "PracticePlanItem" DROP COLUMN "customPurpose",
DROP COLUMN "customConstraints";

ALTER TABLE "PracticePlan" DROP COLUMN "preWorkout";

-- CreateIndex
CREATE INDEX "PlaylistDrill_drillId_idx" ON "PlaylistDrill"("drillId");

-- CreateIndex
CREATE INDEX "PracticePlanItem_drillId_idx" ON "PracticePlanItem"("drillId");
