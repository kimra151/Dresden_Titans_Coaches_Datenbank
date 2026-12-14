-- Standard-Upload-Limit ist 50 MB
ALTER TABLE "SystemSetting" ALTER COLUMN "maxUploadSizeMB" SET DEFAULT 50;

-- 500 war nur der alte Standardwert und hat nie gewirkt, es galten immer 50
UPDATE "SystemSetting" SET "maxUploadSizeMB" = 50 WHERE "maxUploadSizeMB" = 500;

-- Diese Schalter ließen sich bisher speichern, ohne zu wirken. Ohne das Zurücksetzen würde ein
-- vergessener alter Stand beim Deploy alle Coaches aussperren oder Kategorien ausblenden.
UPDATE "SystemSetting" SET "maintenanceMode" = false, "announcementActive" = false;
UPDATE "CategoryConfig" SET "isActive" = true;

-- Wirkungslos, nirgends gelesen
ALTER TABLE "SystemSetting" DROP COLUMN "allowedUploadFormats",
DROP COLUMN "emailTemplateInvite";
